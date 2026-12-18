# Đặc tả hệ thống FitSlot Booking (`docs/spec.md`)

Mốc ngày hệ thống mặc định: `TODAY = 2026-12-22` (`FITSLOT_TODAY`).
Phòng tập mở cửa `06:00`–`22:00`, phút bắt đầu `00` hoặc `30`, chỉ `BOOKED` và `CHECKED_IN` giữ giờ HLV (`CANCELLED` không giữ). Mọi khoản phí phạt/đổi lịch làm tròn đến nghìn đồng (lẻ `>= 500` làm tròn lên, `< 500` bỏ).

## 1. Mục 4.1 — Sửa thứ tự danh sách, lọc theo loại lớp và Check-in
- **Sửa lỗi sắp xếp `GET /api/bookings`:** luôn sắp xếp tăng dần theo `sessionDate`, cùng ngày theo `startTime`, cùng ngày cùng giờ theo `id` (kể cả khi lọc theo `status` hoặc `category`).
- **Lọc theo loại lớp:** `GET /api/bookings?status=&category=`
  - `category` hợp lệ: `YOGA`, `BOXING`, `FITNESS` (lọc theo `booking.trainer.category`), kết hợp được cùng `status`.
  - `category` hoặc `status` không hợp lệ → HTTP `400` `{ "error": "..." }`.
- **Check-in:** `POST /api/bookings/{id}/check-in`
  - Buổi không tồn tại → `404`.
  - Buổi không phải `BOOKED` (`CHECKED_IN` hoặc `CANCELLED`) → `409`.
  - Buổi có `sessionDate != TODAY` → `409`.
  - Hợp lệ: đổi `status = CHECKED_IN`, lưu MySQL, trả HTTP `200` `{ "booking": ... }`.
- **Giao diện React:** thêm ô chọn loại lớp (`YOGA`, `BOXING`, `FITNESS`) và nút `Check-in`.

## 2. Mục 4.2 — Đổi lịch buổi tập có tính phí và lưu lịch sử
- **Bảng lịch sử `reschedule_logs` (MySQL):** `id`, `booking_id`, `old_date`, `old_start_time`, `new_date`, `new_start_time`, `fee`, `created_at` (`TODAY`). Hibernate `ddl-auto=update` tự tạo khi khởi chạy trên `init.sql` gốc.
- **API đổi lịch:** `POST /api/bookings/{id}/reschedule` (body `{ newDate, newStartTime }`)
  - Không tồn tại → `404`; trạng thái khác `BOOKED` → `409`.
  - Hạn đổi: `sessionDate <= TODAY` → `409` (phải đổi trước ngày tập ít nhất 1 ngày).
  - Ngày mới `newDate`: đúng `YYYY-MM-DD` (ngày lịch có thật), `newDate > TODAY`, `newDate <= sessionDate + 7 ngày` → sai trả `400`.
  - Giờ mới `newStartTime`: đúng `HH:mm`, phút `00`/`30`, bắt đầu `>= 06:00` và kết thúc `<= 22:00` theo `trainer.sessionMinutes` → sai trả `400`.
  - Trùng hệt ngày và giờ cũ (`newDate == sessionDate && newStartTime == startTime`) → `400`.
  - Số lần đổi `rescheduleCount >= 2` → `409`.
  - Trùng giờ HLV: kiểm tra các buổi khác của cùng HLV trong `newDate` có trạng thái `BOOKED` hoặc `CHECKED_IN` (bỏ qua chính buổi đang đổi và bỏ qua `CANCELLED`); nối tiếp đúng giờ kết thúc được phép; trùng → `409`.
  - Biểu phí đổi lịch (theo `newStartTime`, trên `booking.price`, làm tròn nghìn đồng):
    - `< 12:00`: `10%`
    - `12:00` đến `< 17:00` (gồm `12:00`, `16:30`): `20%`
    - `>= 17:00`: `30%`
  - Cập nhật `sessionDate`, `startTime`, `rescheduleCount += 1`, `rescheduleFee += fee`, lưu bản ghi `RescheduleLog`, trả HTTP `200` `{ "booking": ..., "fee": ..., "history": [...] }`.
- **API xem chi tiết & lịch sử:** `GET /api/bookings/{id}` trả `{ "booking": ..., "history": [...] }` (`404` nếu không tồn tại).
- **Giao diện React:** nút `Đổi lịch` và nút `Lịch sử` hiển thị lịch sử đổi lưu từ MySQL (tải lại trang vẫn còn).

## 3. Mục 4.3 — Huỷ buổi có phí phạt, Quy tắc tự quyết (vắng mặt) và Báo cáo tháng
- **API huỷ buổi:** `POST /api/bookings/{id}/cancel` (body `{ cancelledBy }`)
  - Không tồn tại → `404`; trạng thái khác `BOOKED` → `409`.
  - `cancelledBy` bắt buộc là `MEMBER` hoặc `GYM`; thiếu hoặc sai → `400`.
  - `daysBefore = ChronoUnit.DAYS.between(TODAY, sessionDate)`.
  - Khi `cancelledBy == MEMBER` và `daysBefore >= 0`:
    - `daysBefore >= 3`: phạt `0%`
    - `daysBefore` là `1` hoặc `2`: phạt `30%`
    - `daysBefore == 0`: phạt `50%`
    - `cancelFee = roundToThousand(price * percent / 100.0)`; `refundAmount = price - cancelFee` (không hoàn `rescheduleFee`).
  - Khi `cancelledBy == GYM`: `cancelFee = 0`, `refundAmount = price + rescheduleFee` (hoàn cả phí đổi lịch).
  - Lưu `cancelFee`, `refundAmount`, `cancelledBy`, `cancelledDate = TODAY`, `status = CANCELLED`, trả HTTP `200` `{ "booking": ... }`.
  - Sau khi `CANCELLED`, check-in hoặc đổi lịch buổi đó đều trả `409`.

### Quy tắc tự quyết: Trường hợp học viên vắng mặt (`sessionDate < TODAY`, vẫn `BOOKED`, chưa check-in)
- **Câu hỏi đặt ra:** Khi một buổi tập đã qua ngày tập (`sessionDate < TODAY`) nhưng vẫn ở trạng thái `BOOKED` do học viên không đến tập (ví dụ buổi `#14`, ngày `2026-12-19`, giá `250.000 VND`), hệ thống xử lý bằng thao tác nào, chuyển sang trạng thái gì, có tính phí phạt hay hoàn tiền không?
- **Quyết định:**
  - Xử lý trực tiếp bằng thao tác **Huỷ buổi (`POST /api/bookings/{id}/cancel`)** với `cancelledBy = "MEMBER"` (lễ tân chốt vắng mặt cho học viên):
    - Chuyển trạng thái buổi từ `BOOKED` sang `CANCELLED`, lưu `cancelledBy = MEMBER`, `cancelledDate = TODAY`.
    - Tính phí phạt **100% giá buổi** (`cancelFee = price`), tiền hoàn **0 VND** (`refundAmount = 0`), và không hoàn phí đổi lịch đã trả (nếu có).
  - Nếu buổi đã qua ngày tập nhưng lễ tân huỷ với `cancelledBy = "GYM"` (do lỗi phòng tập/HLV nghỉ mà quên huỷ trước): giữ nguyên quy tắc GYM huỷ (`cancelFee = 0`, `refundAmount = price + rescheduleFee`).
- **Lý do:** Giữ nguyên 3 trạng thái chuẩn (`BOOKED`, `CHECKED_IN`, `CANCELLED`) và cấu trúc bảng `bookings` sẵn có; học viên vắng mặt không báo trước đã chiếm trọn ca dạy của HLV nên phòng tập giữ 100% giá buổi, khớp tự nhiên với công thức doanh thu tháng (`price + rescheduleFee - refundAmount` cho các buổi `CHECKED_IN` và `CANCELLED`).
- **Ca kiểm chứng:** `POST /api/bookings/14/cancel` với `{"cancelledBy":"MEMBER"}` → HTTP `200`, `status = "CANCELLED"`, `cancelFee = 250000`, `refundAmount = 0`, `cancelledBy = "MEMBER"`, `cancelledDate = "2026-12-22"`.

- **API Báo cáo theo tháng:** `GET /api/reports/monthly?month=YYYY-MM`
  - Thiếu `month` hoặc sai định dạng `YYYY-MM` (tháng không thuộc `01..12`) → `400`.
  - Lọc các buổi có `sessionDate` thuộc tháng `month`, nhóm đủ 3 loại `YOGA`, `BOXING`, `FITNESS` (không có buổi nào thì các số đều bằng `0`).
  - Mỗi loại gồm: `category`, `checkedInCount`, `cancelledCount`, `revenue`.
  - `revenue = sum(price + rescheduleFee - refundAmount)` trên các buổi `CHECKED_IN` và `CANCELLED` (không tính `BOOKED`).
  - Hiển thị đầy đủ trên giao diện React.

## 4. Ngoài phạm vi
- Đăng nhập, phân quyền, quản lý tài khoản học viên hoặc thêm/sửa/xoá HLV.
- Thanh toán trực tuyến, xuất hoá đơn PDF, gửi email/SMS nhắc lịch.
- Tự động đổi trạng thái buổi quá hạn bằng cron job ngầm (lễ tân chủ động chốt vắng mặt qua nút Huỷ).
- Chỉnh sửa `sample-agent.diff`, `database/init.sql` hay thay đổi `FITSLOT_TODAY`.
