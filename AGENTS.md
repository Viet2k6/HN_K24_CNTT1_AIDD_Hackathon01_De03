# FitSlot Booking — Project Conventions (AGENTS.md)

## Commands
- Reset MySQL sample database (`fitslot_db`): `Get-Content fitslot-booking/database/init.sql | mysql -u root -p`
- Run Backend (port 8080): `cd fitslot-booking/backend; .\gradlew.bat bootRun`
- Compile Backend: `cd fitslot-booking/backend; .\gradlew.bat compileJava`
- Health check: `GET http://localhost:8080/api/health` → `{"ok":true,"today":"2026-12-22"}`
- Run Frontend dev (port 5173): `cd fitslot-booking/frontend; npm install; npm run dev`
- Build Frontend check: `cd fitslot-booking/frontend; npm run build`
- Inspect Git status & changes: `git status --short` and `git diff --stat`

## Repository Structure
- `fitslot-booking/database/init.sql`: MySQL schema (`trainers`, `bookings`) with 6 trainers and 22 sample bookings.
- `fitslot-booking/backend/src/main/java/com/fitslot/`:
  - `controller/`: `HealthController`, `TrainerController`, `BookingController`, `ReportController`.
  - `model/`: `Trainer`, `Booking`, `BookingStatus`, `CancelledBy`, `ClassCategory`, `RescheduleLog`.
  - `repository/`: `TrainerRepository`, `BookingRepository`, `RescheduleLogRepository`.
  - `service/`: `BookingService`, `ReportService`.
  - `dto/`: request/response DTOs.
  - `exception/`: `ApiException`, `GlobalExceptionHandler`.
- `fitslot-booking/frontend/src/`: `App.jsx`, `api/bookingsApi.js`, `styles.css`.
- `sample-agent.diff`: Read-only diff for section 4.4 critique.
- `submission.md`: Submission sheet and real verification evidence.

## Code Conventions
- All new file, class, variable, method, table, column, and JSON field names must be meaningful English.
- System date `TODAY` must always come from `${fitslot.today:2026-12-22}` (`FITSLOT_TODAY`), never `LocalDate.now()`.
- Money rounding to nearest 1,000 VND (half-up: `>= 500` rounds up, `< 500` rounds down): use `roundToThousand(double amount)` = `(int) (Math.floor((amount + 500.0) / 1000.0) * 1000)` (or `Math.round(amount / 1000.0) * 1000` for non-negative VND), NEVER integer division before rounding.
- Date parsing must use `ResolverStyle.STRICT` (`uuuu-MM-dd`) so invalid calendar dates like `2026-02-31` return HTTP `400`.
- Trainer busy check must ONLY consider `ACTIVE_STATUSES = [BOOKED, CHECKED_IN]` (never `CANCELLED`), and exclude the booking itself when rescheduling.
- Error responses always return `{ "error": "..." }` with `400` (invalid input), `404` (not found), or `409` (invalid state/business rule).
- Booking list must ALWAYS be sorted by `sessionDate ASC, startTime ASC, id ASC` (with or without filters).
- Do not hardcode IDs, dates, times, or prices from `init.sql` (grading runs on a different dataset).

## Prohibited Actions
- Never commit `fitslot-booking/.env`, `fitslot-booking/backend/build/`, `fitslot-booking/backend/.gradle/`, `fitslot-booking/frontend/node_modules/`, or `fitslot-booking/frontend/dist/`.
- Never modify `sample-agent.diff` or `fitslot-booking/database/init.sql`.
- Never change default `FITSLOT_TODAY` away from `2026-12-22`.
- Never fabricate test results in `submission.md`; always record real inputs and outputs.
