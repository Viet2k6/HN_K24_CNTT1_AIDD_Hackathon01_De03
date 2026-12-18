# PHIẾU NỘP BÀI – HACKATHON 01

- **Mã đề:** 03
- **Họ và tên:** Trần Đăng Việt
- **Lớp:** CNTT1
- **Link repository GitHub:** https://github.com/Viet2k6/HN_K24_CNTT1_AIDD_Hackathon01_De03
- **Hệ điều hành:** Windows 11
- **Phiên bản Java, Node.js:** Java 17.0.12 (Gradle Wrapper 9.8.0) / Java 23.0.2, Node.js v22.18.0, npm 11.6.0, MySQL 8.0

---

## 1. Tài liệu chuẩn bị trước khi giao việc cho agent (mục 4.5)

Ghi đường dẫn các tệp quy ước dự án, đặc tả và kế hoạch trong repository (giảng viên chấm trực tiếp trên các tệp này). Ghi rõ tệp và mục chứa quyết định của bạn về trường hợp học viên vắng mặt (mục 4.3):

```text
- Quy ước dự án cho agent: AGENTS.md
- Tài liệu đặc tả (gồm trường hợp biên và Ngoài phạm vi): docs/spec.md
- Quyết định tự quyết cho trường hợp học viên vắng mặt (mục 4.3): nằm trong tệp docs/spec.md, mục "3. Mục 4.3 — ... > Quy tắc tự quyết: Trường hợp học viên vắng mặt (sessionDate < TODAY, vẫn BOOKED, chưa check-in)".
  + Tóm tắt quyết định: Xử lý bằng thao tác Huỷ buổi (POST /api/bookings/{id}/cancel) với cancelledBy = "MEMBER" -> chuyển trạng thái thành CANCELLED, cancelledDate = TODAY, phạt 100% giá buổi (cancelFee = price), hoàn 0 VND (refundAmount = 0), không hoàn phí đổi lịch.
- Kế hoạch chia việc theo từng bước có cách kiểm: docs/plan.md
```

---

## 2. Bằng chứng chạy thật – mục 4.1 (Thứ tự danh sách, lọc theo loại lớp, check-in)

Ghi đầu vào và kết quả chạy thật: ca thành công và ca lỗi (VD: thứ tự danh sách sau khi sửa, lọc loại lớp, loại sai, check-in đúng ngày, check-in khác ngày, check-in buổi không tồn tại).

```shell
# Môi trường: FITSLOT_TODAY=2026-12-22, MySQL fitslot_db nạp sạch từ fitslot-booking/database/init.sql (22 buổi)
GET  http://localhost:8080/api/health
GET  http://localhost:8080/api/bookings
GET  http://localhost:8080/api/bookings?status=BOOKED&category=YOGA
GET  http://localhost:8080/api/bookings?category=PILATES
POST http://localhost:8080/api/bookings/1/check-in
POST http://localhost:8080/api/bookings/1/check-in
POST http://localhost:8080/api/bookings/2/check-in
POST http://localhost:8080/api/bookings/6/check-in
POST http://localhost:8080/api/bookings/999/check-in
```

```text
GET http://localhost:8080/api/health -> HTTP 200
{"ok":true,"today":"2026-12-22"}

GET /api/bookings -> HTTP 200 (count=22, 5 buổi đầu tiên sau khi sửa thứ tự ngày -> giờ -> id):
  #18 2026-11-12 08:00 YOGA CHECKED_IN
  #17 2026-11-20 18:00 FITNESS CANCELLED
  #16 2026-11-28 09:00 BOXING CHECKED_IN
  #22 2026-12-05 19:30 FITNESS CHECKED_IN
  #20 2026-12-10 06:30 FITNESS CANCELLED

GET /api/bookings?status=BOOKED&category=YOGA -> HTTP 200 (count=4):
  #1 2026-12-22 07:00 YOGA BOOKED
  #8 2026-12-25 19:00 YOGA BOOKED
  #9 2026-12-27 08:00 YOGA BOOKED
  #21 2026-12-30 12:00 YOGA BOOKED

GET http://localhost:8080/api/bookings?category=PILATES -> HTTP 400
{"error":"Invalid category filter: PILATES"}

POST http://localhost:8080/api/bookings/1/check-in -> HTTP 200
{"booking":{"id":1,"trainer":{"id":1,"name":"Nguyen Thu Ha","category":"YOGA","sessionPrice":185000,"sessionMinutes":60},"memberName":"Nguyen Minh Anh","sessionDate":"2026-12-22","startTime":"07:00","price":185000,"status":"CHECKED_IN","rescheduleCount":0,"rescheduleFee":0,"cancelFee":0,"refundAmount":0,"cancelledBy":null,"cancelledDate":null,"endTime":"08:00"}}

POST http://localhost:8080/api/bookings/1/check-in -> HTTP 409
{"error":"Only BOOKED sessions can be checked in (current status: CHECKED_IN)"}

POST http://localhost:8080/api/bookings/2/check-in -> HTTP 409
{"error":"Check-in is only allowed on session date (2026-12-24 != 2026-12-22)"}

POST http://localhost:8080/api/bookings/6/check-in -> HTTP 409
{"error":"Only BOOKED sessions can be checked in (current status: CANCELLED)"}

POST http://localhost:8080/api/bookings/999/check-in -> HTTP 404
{"error":"Booking not found: 999"}
```

---

## 3. Bằng chứng chạy thật – mục 4.2 (Đổi lịch và lịch sử)

Ghi các ca: đổi sang từng khung giờ (có ca làm tròn phí), trùng giờ HLV, buổi nối tiếp đúng giờ kết thúc, đổi lần 3, ngày hoặc giờ mới sai, buổi hôm nay, xem lịch sử.

```shell
# Môi trường: FITSLOT_TODAY=2026-12-22, MySQL fitslot_db nạp sạch từ init.sql
POST http://localhost:8080/api/bookings/8/reschedule  {"newDate":"2026-12-26","newStartTime":"07:00"}  # <12:00 (10%, 18.500 -> 19.000)
POST http://localhost:8080/api/bookings/4/reschedule  {"newDate":"2026-12-24","newStartTime":"12:00"}  # 12:00 (20%, 44.000)
POST http://localhost:8080/api/bookings/10/reschedule {"newDate":"2026-12-25","newStartTime":"16:30"}  # 16:30 (20%, 50.000)
POST http://localhost:8080/api/bookings/7/reschedule  {"newDate":"2026-12-26","newStartTime":"18:00"}  # >=17:00 (30%, 52.500 -> 53.000; #6 CANCELLED không chặn)
POST http://localhost:8080/api/bookings/5/reschedule  {"newDate":"2026-12-24","newStartTime":"12:30"}  # trùng #4 (12:00-13:30) -> 409
POST http://localhost:8080/api/bookings/5/reschedule  {"newDate":"2026-12-24","newStartTime":"13:30"}  # nối tiếp đúng giờ kết thúc -> 200
POST http://localhost:8080/api/bookings/9/reschedule  {"newDate":"2026-12-28","newStartTime":"09:00"}  # đổi lần 3 -> 409
POST http://localhost:8080/api/bookings/1/reschedule  {"newDate":"2026-12-23","newStartTime":"09:00"}  # buổi hôm nay -> 409
POST http://localhost:8080/api/bookings/11/reschedule {"newDate":"2026-12-23","newStartTime":"09:00"}  # CHECKED_IN -> 409
POST http://localhost:8080/api/bookings/999/reschedule {"newDate":"2026-12-23","newStartTime":"09:00"} # không tồn tại -> 404
POST http://localhost:8080/api/bookings/2/reschedule  {"newDate":"2027-01-01","newStartTime":"10:00"}  # quá 7 ngày -> 400
POST http://localhost:8080/api/bookings/2/reschedule  {"newDate":"2026-02-31","newStartTime":"10:00"}  # ngày lịch sai -> 400
POST http://localhost:8080/api/bookings/2/reschedule  {"newDate":"2026-12-22","newStartTime":"10:00"}  # không sau TODAY -> 400
POST http://localhost:8080/api/bookings/2/reschedule  {"newDate":"2026-12-25","newStartTime":"10:15"}  # phút không phải 00/30 -> 400
POST http://localhost:8080/api/bookings/2/reschedule  {"newDate":"2026-12-24","newStartTime":"18:00"}  # trùng ngày giờ cũ -> 400
GET  http://localhost:8080/api/bookings/8
```

```text
POST /api/bookings/8/reschedule  -> HTTP 200 {"fee":19000,"booking":{"id":8,"sessionDate":"2026-12-26","startTime":"07:00","rescheduleCount":1,"rescheduleFee":19000,...},"history":[{"id":1,"bookingId":8,"oldDate":"2026-12-25","oldStartTime":"19:00","newDate":"2026-12-26","newStartTime":"07:00","fee":19000,"createdAt":"2026-12-22"}]}
POST /api/bookings/4/reschedule  -> HTTP 200 {"fee":44000,"booking":{"id":4,"sessionDate":"2026-12-24","startTime":"12:00","endTime":"13:30","rescheduleCount":1,"rescheduleFee":44000,...}}
POST /api/bookings/10/reschedule -> HTTP 200 {"fee":50000,"booking":{"id":10,"sessionDate":"2026-12-25","startTime":"16:30","endTime":"17:30","rescheduleCount":1,"rescheduleFee":50000,...}}
POST /api/bookings/7/reschedule  -> HTTP 200 {"fee":53000,"booking":{"id":7,"sessionDate":"2026-12-26","startTime":"18:00","rescheduleCount":1,"rescheduleFee":53000,...}}
POST /api/bookings/5/reschedule (12:30) -> HTTP 409 {"error":"The trainer already has an active session at the new time"}
POST /api/bookings/5/reschedule (13:30) -> HTTP 200 {"fee":44000,"booking":{"id":5,"sessionDate":"2026-12-24","startTime":"13:30","endTime":"15:00","rescheduleCount":1,"rescheduleFee":44000,...}}
POST /api/bookings/9/reschedule  -> HTTP 409 {"error":"Maximum reschedule limit (2) reached"}
POST /api/bookings/1/reschedule  -> HTTP 409 {"error":"Must reschedule at least 1 day before session date (2026-12-22)"}
POST /api/bookings/11/reschedule -> HTTP 409 {"error":"Only BOOKED sessions can be rescheduled (current status: CHECKED_IN)"}
POST /api/bookings/999/reschedule -> HTTP 404 {"error":"Booking not found: 999"}
POST /api/bookings/2/reschedule (2027-01-01) -> HTTP 400 {"error":"newDate cannot be more than 7 days after current sessionDate (2026-12-31)"}
POST /api/bookings/2/reschedule (2026-02-31) -> HTTP 400 {"error":"newDate is not a valid calendar date"}
POST /api/bookings/2/reschedule (2026-12-22) -> HTTP 400 {"error":"newDate must be after TODAY (2026-12-22)"}
POST /api/bookings/2/reschedule (10:15)      -> HTTP 400 {"error":"newStartTime must start on the hour or half hour"}
POST /api/bookings/2/reschedule (same)       -> HTTP 400 {"error":"newDate and newStartTime must differ from current session"}
GET  /api/bookings/8 -> HTTP 200 (trả về booking #8 cùng mảng history có 1 bản ghi id=1)

Kiểm tra trực tiếp bảng fitslot_db.reschedule_logs trong MySQL:
id  booking_id  old_date    old_start_time   new_date    new_start_time   fee    created_at
1   8           2026-12-25  19:00:00.000000  2026-12-26  07:00:00.000000  19000  2026-12-22
2   4           2026-12-23  09:00:00.000000  2026-12-24  12:00:00.000000  44000  2026-12-22
3   10          2026-12-24  06:30:00.000000  2026-12-25  16:30:00.000000  50000  2026-12-22
4   7           2026-12-28  07:00:00.000000  2026-12-26  18:00:00.000000  53000  2026-12-22
5   5           2026-12-26  17:00:00.000000  2026-12-24  13:30:00.000000  44000  2026-12-22
```

---

## 4. Bằng chứng chạy thật – mục 4.3 (Huỷ buổi và báo cáo)

Ghi các ca: MEMBER huỷ báo trước 1–2 ngày, huỷ đúng ngày tập, báo trước từ 3 ngày, GYM huỷ buổi đã đổi lịch, bên huỷ sai, huỷ buổi đã check-in, học viên vắng mặt (theo quyết định của bạn), báo cáo một tháng, báo cáo sai tham số.

```shell
# Môi trường: FITSLOT_TODAY=2026-12-22, MySQL fitslot_db nạp sạch từ init.sql
GET  http://localhost:8080/api/reports/monthly?month=2026-11
GET  http://localhost:8080/api/reports/monthly?month=2026-12
GET  http://localhost:8080/api/reports/monthly?month=2026-13
GET  http://localhost:8080/api/reports/monthly
POST http://localhost:8080/api/bookings/4/cancel  {"cancelledBy":"MEMBER"}  # báo trước 1 ngày (30%)
POST http://localhost:8080/api/bookings/1/cancel  {"cancelledBy":"MEMBER"}  # đúng ngày (50%, 92.500 -> 93.000)
POST http://localhost:8080/api/bookings/8/cancel  {"cancelledBy":"MEMBER"}  # báo trước 3 ngày (0%)
POST http://localhost:8080/api/bookings/9/cancel  {"cancelledBy":"GYM"}     # GYM huỷ hoàn cả phí đổi lịch 45.000
POST http://localhost:8080/api/bookings/7/reschedule {"newDate":"2026-12-26","newStartTime":"18:00"}
POST http://localhost:8080/api/bookings/7/cancel  {"cancelledBy":"MEMBER"}  # MEMBER huỷ không hoàn phí đổi lịch 53.000
POST http://localhost:8080/api/bookings/14/cancel {"cancelledBy":"MEMBER"}  # vắng mặt (2026-12-19 < TODAY): phạt 100%, hoàn 0
POST http://localhost:8080/api/bookings/2/cancel  {"cancelledBy":"TRAINER"} # bên huỷ sai -> 400
POST http://localhost:8080/api/bookings/11/cancel {"cancelledBy":"MEMBER"}  # CHECKED_IN -> 409
POST http://localhost:8080/api/bookings/999/cancel {"cancelledBy":"MEMBER"} # không tồn tại -> 404
POST http://localhost:8080/api/bookings/4/check-in                          # check-in sau CANCELLED -> 409
POST http://localhost:8080/api/bookings/4/reschedule {"newDate":"2026-12-25","newStartTime":"10:00"} # đổi sau CANCELLED -> 409
```

```text
GET /api/reports/monthly?month=2026-11 -> HTTP 200
{"month":"2026-11","categories":[{"category":"YOGA","checkedInCount":1,"cancelledCount":0,"revenue":150000},{"category":"BOXING","checkedInCount":1,"cancelledCount":0,"revenue":220000},{"category":"FITNESS","checkedInCount":0,"cancelledCount":1,"revenue":150000}],"totals":{"checkedInCount":2,"cancelledCount":1,"revenue":520000}}

GET /api/reports/monthly?month=2026-12 -> HTTP 200
{"month":"2026-12","categories":[{"category":"YOGA","checkedInCount":1,"cancelledCount":1,"revenue":230000},{"category":"BOXING","checkedInCount":0,"cancelledCount":0,"revenue":0},{"category":"FITNESS","checkedInCount":3,"cancelledCount":2,"revenue":810000}],"totals":{"checkedInCount":4,"cancelledCount":3,"revenue":1040000}}

GET /api/reports/monthly?month=2026-13 -> HTTP 400 {"error":"Invalid month: 2026-13"}
GET /api/reports/monthly               -> HTTP 400 {"error":"month must be in YYYY-MM format (e.g. 2026-11)"}

POST /api/bookings/4/cancel  (MEMBER) -> HTTP 200 {"booking":{"id":4,"price":220000,"status":"CANCELLED","cancelFee":66000,"refundAmount":154000,"cancelledBy":"MEMBER","cancelledDate":"2026-12-22",...}}
POST /api/bookings/1/cancel  (MEMBER) -> HTTP 200 {"booking":{"id":1,"price":185000,"status":"CANCELLED","cancelFee":93000,"refundAmount":92000,"cancelledBy":"MEMBER","cancelledDate":"2026-12-22",...}}
POST /api/bookings/8/cancel  (MEMBER) -> HTTP 200 {"booking":{"id":8,"price":185000,"status":"CANCELLED","cancelFee":0,"refundAmount":185000,"cancelledBy":"MEMBER","cancelledDate":"2026-12-22",...}}
POST /api/bookings/9/cancel  (GYM)    -> HTTP 200 {"booking":{"id":9,"price":150000,"rescheduleFee":45000,"status":"CANCELLED","cancelFee":0,"refundAmount":195000,"cancelledBy":"GYM","cancelledDate":"2026-12-22",...}}
POST /api/bookings/7/cancel  (MEMBER) -> HTTP 200 {"booking":{"id":7,"price":175000,"rescheduleFee":53000,"status":"CANCELLED","cancelFee":0,"refundAmount":175000,"cancelledBy":"MEMBER","cancelledDate":"2026-12-22",...}}
POST /api/bookings/14/cancel (MEMBER, vắng mặt) -> HTTP 200 {"booking":{"id":14,"sessionDate":"2026-12-19","price":250000,"status":"CANCELLED","cancelFee":250000,"refundAmount":0,"cancelledBy":"MEMBER","cancelledDate":"2026-12-22",...}}

POST /api/bookings/2/cancel (TRAINER) -> HTTP 400 {"error":"Invalid cancelledBy: TRAINER (must be MEMBER or GYM)"}
POST /api/bookings/11/cancel          -> HTTP 409 {"error":"Only BOOKED sessions can be cancelled (current status: CHECKED_IN)"}
POST /api/bookings/999/cancel         -> HTTP 404 {"error":"Booking not found: 999"}
POST /api/bookings/4/check-in         -> HTTP 409 {"error":"Only BOOKED sessions can be checked in (current status: CANCELLED)"}
POST /api/bookings/4/reschedule       -> HTTP 409 {"error":"Only BOOKED sessions can be rescheduled (current status: CANCELLED)"}
```

---

## 5. Phản biện mã agent – mục 4.4 (`sample-agent.diff`)

| STT | Đoạn mã lỗi | Hậu quả khi chạy thật (ví dụ bằng dữ liệu mẫu) | Cách sửa đúng |
|---|---|---|---|
| 1 | `BookingService.java` — hàm `checkInBooking` (`sample-agent.diff` dòng 280–283): `Booking booking = bookingRepository.findById(bookingId).orElse(null);` rồi gộp `if (booking == null \|\| booking.getStatus() != BookingStatus.BOOKED)` ném `HttpStatus.CONFLICT` (409). | Khi check-in một buổi không tồn tại (VD `POST /api/bookings/999/check-in`), hệ thống trả sai mã HTTP `409 Conflict` thay vì `404 Not Found` như quy định mục 4.1 (`Buổi không tồn tại → 404`). | Tách riêng kiểm tra tồn tại bằng `Booking booking = findBooking(bookingId);` (ném `ApiException(HttpStatus.NOT_FOUND, "Booking not found")`), sau đó mới kiểm tra `booking.getStatus() != BookingStatus.BOOKED` để ném `409 Conflict`. |
| 2 | `BookingRepository.java` (dòng 148) & `BookingService.java` — hàm `rescheduleBooking` (`sample-agent.diff` dòng 317–320): dùng `bookingRepository.findByTrainerIdAndSessionDate(trainer.getId(), newDate)` mà không lọc trạng thái `ACTIVE_STATUSES` (`BOOKED`, `CHECKED_IN`). | Các buổi đã huỷ (`CANCELLED`) vẫn bị tính là đang giữ giờ HLV, vi phạm mục 3 ("Buổi CANCELLED không giữ"). Ví dụ trên dữ liệu mẫu: HLV 6 có buổi `#6` (`2026-12-26 18:00`, `CANCELLED`); khi đổi buổi `#7` (HLV 6, `2026-12-28 07:00`) sang `2026-12-26 18:00` sẽ bị từ chối oan `409` dù khung giờ đó đang trống. | Thay bằng `bookingRepository.findByTrainerIdAndSessionDateAndStatusIn(trainer.getId(), newDate, ACTIVE_STATUSES)` (với `ACTIVE_STATUSES = [BOOKED, CHECKED_IN]`) để chỉ xét các buổi còn hiệu lực. |
| 3 | `BookingService.java` — hàm `rescheduleBooking` (`sample-agent.diff` dòng 325): `int fee = Math.round(booking.getPrice() * percent / 100 / 1000) * 1000;`. | Dùng phép chia số nguyên `int` (`/ 100 / 1000`) làm cắt cụt phần lẻ trước khi `Math.round` chạy, khiến phí luôn bị làm tròn xuống thay vì làm tròn đến nghìn đồng (`>= 500` làm tròn lên). Ví dụ trên dữ liệu mẫu: đổi buổi `#8` (giá `185.000`) sang `07:00` (`10%`): `185000 * 10 / 100 = 18500`, `18500 / 1000 = 18` → trả sai `18.000` thay vì `19.000` (hoặc đổi `#7` giá `175.000` sang `18:00` 30%: `52.500` bị ra `52.000` thay vì `53.000`). | Chuyển sang số thực trước khi chia và làm tròn nửa lên theo nghìn đồng: `(int) (Math.floor(((booking.getPrice() * (double) percent / 100.0) + 500.0) / 1000.0) * 1000)`. |

---

## 6. Git, phạm vi sửa và build (mục 4.5)

Dán kết quả `git log --oneline`, `git diff --stat <commit đầu> HEAD`, `git status` và `npm run build` (trong `frontend/`). Ghi 1–2 câu nhận xét: có tệp nào bị sửa ngoài phạm vi không.

```text
=== git log --oneline (trước commit submission.md) ===
85cc546 feat(4.3): implement cancellation penalties, no-show rule, monthly report, and React UI
83276a0 feat(4.2): implement paid rescheduling with rounding, conflict check, and history
520058e feat(4.1): fix booking sort order, add category filter and check-in
1526f93 docs: add AGENTS.md, spec with no-show rule, and implementation plan
1ebd1a1 chore: initial starter kit baseline

=== git diff --stat 1ebd1a1..HEAD ===
 AGENTS.md                                          |  39 ++++
 docs/plan.md                                       |  87 ++++++++
 docs/spec.md                                       |  71 ++++++
 .../com/fitslot/controller/BookingController.java  |  35 ++-
 .../com/fitslot/controller/ReportController.java   |  23 ++
 .../java/com/fitslot/dto/CancelBookingRequest.java |   8 +
 .../java/com/fitslot/dto/MonthlyReportResponse.java|  55 +++++
 .../java/com/fitslot/dto/RescheduleBookingRequest.java | 12 ++
 .../main/java/com/fitslot/model/RescheduleLog.java |  61 ++++++
 .../com/fitslot/repository/BookingRepository.java  |   4 +-
 .../repository/RescheduleLogRepository.java        |   9 +
 .../java/com/fitslot/service/BookingService.java   | 212 +++++++++++++++++-
 .../java/com/fitslot/service/ReportService.java    |  80 +++++++
 fitslot-booking/frontend/src/App.jsx               | 239 ++++++++++++++++++++-
 fitslot-booking/frontend/src/api/bookingsApi.js    |  37 +++-
 15 files changed, 959 insertions(+), 13 deletions(-)

=== npm run build (fitslot-booking/frontend) ===
> fitslot-frontend@1.0.0 build
> vite build

vite v5.4.21 building for production...
transforming...
✓ 32 modules transformed.
dist/index.html                   0.41 kB │ gzip:  0.28 kB
dist/assets/index-D5ARogeF.css    0.97 kB │ gzip:  0.47 kB
dist/assets/index-DUfn1xQ1.js   152.38 kB │ gzip: 48.73 kB
✓ built in 1.70s

Nhận xét phạm vi sửa: Toàn bộ 15 tệp thay đổi (cộng submission.md ở commit cuối) đều nằm gọn trong phạm vi yêu cầu của mục 4.1–4.5. Không có tệp nào bị sửa ngoài phạm vi: sample-agent.diff và database/init.sql giữ nguyên 100%, đồng thời .env, backend/build/, backend/.gradle/, frontend/node_modules/ và frontend/dist/ không nằm trong Git.
```
