# Kế hoạch triển khai FitSlot Booking (`docs/plan.md`)

**Spec:** `docs/spec.md`
**Conventions:** `AGENTS.md`

---

### Task 1: Mục 4.1 — Sửa thứ tự danh sách, lọc loại lớp và Check-in
**Files:**
- Modify: `fitslot-booking/backend/src/main/java/com/fitslot/repository/BookingRepository.java`
- Modify: `fitslot-booking/backend/src/main/java/com/fitslot/service/BookingService.java`
- Modify: `fitslot-booking/backend/src/main/java/com/fitslot/controller/BookingController.java`
- Modify: `fitslot-booking/frontend/src/api/bookingsApi.js`
- Modify: `fitslot-booking/frontend/src/App.jsx`

**Interfaces:**
- Produces: `GET /api/bookings?status=&category=` (đúng thứ tự `sessionDate, startTime, id`), `POST /api/bookings/{id}/check-in`, ô chọn loại lớp và nút `Check-in` trên React UI.

**Verification:**
- Run: `GET /api/bookings` → Expected: HTTP `200`, buổi đầu tiên là `#18` (`2026-11-12 08:00`), không phải `#12`.
- Run: `GET /api/bookings?status=BOOKED&category=YOGA` → Expected: HTTP `200`, chỉ gồm buổi `BOOKED` của HLV `YOGA`, đúng thứ tự ngày/giờ.
- Run: `GET /api/bookings?category=PILATES` → Expected: HTTP `400`.
- Run: `POST /api/bookings/1/check-in` (`2026-12-22`) → Expected: HTTP `200`, `status = CHECKED_IN`.
- Run: `POST /api/bookings/2/check-in` (`2026-12-24`) → Expected: HTTP `409`; `POST /api/bookings/999/check-in` → HTTP `404`.

---

### Task 2: Mục 4.2 — Đổi lịch buổi tập có tính phí và lưu lịch sử
**Files:**
- Create: `fitslot-booking/backend/src/main/java/com/fitslot/model/RescheduleLog.java`
- Create: `fitslot-booking/backend/src/main/java/com/fitslot/repository/RescheduleLogRepository.java`
- Create: `fitslot-booking/backend/src/main/java/com/fitslot/dto/RescheduleBookingRequest.java`
- Modify: `fitslot-booking/backend/src/main/java/com/fitslot/service/BookingService.java`
- Modify: `fitslot-booking/backend/src/main/java/com/fitslot/controller/BookingController.java`
- Modify: `fitslot-booking/frontend/src/api/bookingsApi.js`
- Modify: `fitslot-booking/frontend/src/App.jsx`

**Interfaces:**
- Consumes: `BookingRepository`, `BookingService`, `BookingController` (Task 1).
- Produces: bảng `reschedule_logs`, `POST /api/bookings/{id}/reschedule`, `GET /api/bookings/{id}`, nút `Đổi lịch` và bảng xem `Lịch sử` trên React UI.

**Verification:**
- Run: `POST /api/bookings/8/reschedule` (`2026-12-26`, `07:00`) → Expected: HTTP `200`, `fee = 19000` (10% × 185.000 = 18.500 → 19.000).
- Run: `POST /api/bookings/4/reschedule` (`2026-12-24`, `12:00`) → Expected: HTTP `200`, `fee = 44000` (20% × 220.000).
- Run: `POST /api/bookings/5/reschedule` (`2026-12-23`, `10:00`) → Expected: HTTP `409` (trùng `#4` 09:00–10:30); đổi sang `10:30` → HTTP `200` (nối tiếp được phép).
- Run: `POST /api/bookings/7/reschedule` (`2026-12-26`, `18:00`) → Expected: HTTP `200`, `fee = 53000` (30% × 175.000 = 52.500 → 53.000; `#6` đã `CANCELLED` không chặn).
- Run: `POST /api/bookings/9/reschedule` (đã đổi 2 lần) → Expected: HTTP `409`; `POST /api/bookings/1/reschedule` (hôm nay) → HTTP `409`; ngày/giờ sai → HTTP `400`.

---

### Task 3: Mục 4.3 — Huỷ buổi, Xử lý vắng mặt, Báo cáo theo tháng & Build React
**Files:**
- Create: `fitslot-booking/backend/src/main/java/com/fitslot/dto/CancelBookingRequest.java`
- Create: `fitslot-booking/backend/src/main/java/com/fitslot/dto/MonthlyReportResponse.java`
- Create: `fitslot-booking/backend/src/main/java/com/fitslot/service/ReportService.java`
- Create: `fitslot-booking/backend/src/main/java/com/fitslot/controller/ReportController.java`
- Modify: `fitslot-booking/backend/src/main/java/com/fitslot/service/BookingService.java`
- Modify: `fitslot-booking/backend/src/main/java/com/fitslot/controller/BookingController.java`
- Modify: `fitslot-booking/frontend/src/api/bookingsApi.js`
- Modify: `fitslot-booking/frontend/src/App.jsx`
- Modify: `fitslot-booking/frontend/src/styles.css`

**Interfaces:**
- Consumes: `BookingService`, `BookingRepository` (Task 1, Task 2).
- Produces: `POST /api/bookings/{id}/cancel` (gồm quy tắc tự quyết vắng mặt), `GET /api/reports/monthly?month=YYYY-MM`, giao diện Huỷ buổi & Báo cáo theo tháng trên React UI.

**Verification:**
- Run: `POST /api/bookings/4/cancel` (`MEMBER`, báo trước 1 ngày) → Expected: HTTP `200`, `cancelFee = 66000`, `refundAmount = 154000`.
- Run: `POST /api/bookings/1/cancel` (`MEMBER`, đúng ngày) → Expected: HTTP `200`, `cancelFee = 93000` (50% × 185.000 = 92.500 → 93.000), `refundAmount = 92000`.
- Run: `POST /api/bookings/9/cancel` (`GYM`, đã có `rescheduleFee = 45000`) → Expected: HTTP `200`, `cancelFee = 0`, `refundAmount = 195000`.
- Run: `POST /api/bookings/14/cancel` (`MEMBER`, học viên vắng mặt `2026-12-19 < TODAY`) → Expected: HTTP `200`, `cancelFee = 250000`, `refundAmount = 0`.
- Run: `GET /api/reports/monthly?month=2026-11` → Expected: HTTP `200`, đủ 3 loại `YOGA`, `BOXING`, `FITNESS` với doanh thu chính xác; `month=2026-13` → HTTP `400`.
- Run: `cd fitslot-booking/frontend; npm run build` → Expected: build thành công không lỗi.

---

### Task 4: Mục 4.4 — Phản biện `sample-agent.diff` và hoàn thiện `submission.md`
**Files:**
- Modify: `submission.md`

**Interfaces:**
- Consumes: `sample-agent.diff` (chỉ đọc), bằng chứng chạy thật trên `init.sql` (Task 1–3), `git log --oneline`, `git diff --stat`, `git status`, `npm run build`.
- Produces: `submission.md` hoàn chỉnh cả 6 mục.

**Verification:**
- Run: `git status --short` → Expected: sạch, không có `.env`, `build/`, `.gradle/`, `node_modules/`, `dist/`.
- Run: `git diff 1ebd1a1 -- sample-agent.diff` → Expected: không in gì.
