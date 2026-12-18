import { useEffect, useState } from "react";
import {
  cancelBooking,
  checkInBooking,
  createBooking,
  fetchBookingDetail,
  fetchBookings,
  fetchHealth,
  fetchMonthlyReport,
  fetchTrainers,
  rescheduleBooking,
} from "./api/bookingsApi";

const INITIAL_FORM = {
  trainerId: "1",
  memberName: "",
  sessionDate: "2026-12-24",
  startTime: "09:00",
};

const STATUS_LABELS = {
  BOOKED: "Đã đặt",
  CHECKED_IN: "Đã đến tập",
  CANCELLED: "Đã huỷ",
};

const CATEGORY_LABELS = {
  YOGA: "Yoga",
  BOXING: "Boxing",
  FITNESS: "Thể hình",
};

const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")} VND`;

export default function App() {
  const [today, setToday] = useState("...");
  const [trainers, setTrainers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [filters, setFilters] = useState({ status: "", category: "" });
  const [banner, setBanner] = useState(null);

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({ newDate: "", newStartTime: "09:00" });
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelledBy, setCancelledBy] = useState("MEMBER");
  const [historyDetail, setHistoryDetail] = useState(null);

  const [reportMonth, setReportMonth] = useState("2026-11");
  const [report, setReport] = useState(null);

  async function refreshList(nextFilters = filters) {
    try {
      const [healthData, bookingsData] = await Promise.all([fetchHealth(), fetchBookings(nextFilters)]);
      setToday(healthData.today);
      setBookings(bookingsData.bookings);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function loadReport(monthValue = reportMonth) {
    try {
      const data = await fetchMonthlyReport(monthValue);
      setReport(data);
    } catch (err) {
      setReport(null);
      setBanner({ type: "err", text: err.message });
    }
  }

  useEffect(() => {
    refreshList();
    loadReport("2026-11");
    fetchTrainers()
      .then((data) => setTrainers(data.trainers))
      .catch((err) => setBanner({ type: "err", text: err.message }));
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    try {
      const data = await createBooking({ ...form, trainerId: Number(form.trainerId) });
      setBanner({ type: "ok", text: `Đã đặt buổi #${data.booking.id}` });
      setForm(INITIAL_FORM);
      await refreshList();
      await loadReport(reportMonth);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  function changeFilter(field, value) {
    const next = { ...filters, [field]: value };
    setFilters(next);
    refreshList(next);
  }

  async function handleCheckIn(booking) {
    try {
      const data = await checkInBooking(booking.id);
      setBanner({ type: "ok", text: `Đã check-in buổi #${data.booking.id} (${data.booking.memberName}).` });
      await refreshList();
      await loadReport(reportMonth);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  function openReschedule(booking) {
    setCancelTarget(null);
    setRescheduleTarget(booking);
    setRescheduleForm({ newDate: booking.sessionDate, newStartTime: booking.startTime });
    setBanner(null);
  }

  async function handleRescheduleSubmit(event) {
    event.preventDefault();
    if (!rescheduleTarget) return;
    try {
      const data = await rescheduleBooking(rescheduleTarget.id, rescheduleForm);
      setBanner({
        type: "ok",
        text: `Đã đổi buổi #${data.booking.id} sang ${data.booking.sessionDate} ${data.booking.startTime}. Phí lần đổi: ${money(data.fee)}.`,
      });
      setHistoryDetail({ booking: data.booking, history: data.history });
      setRescheduleTarget(null);
      await refreshList();
      await loadReport(reportMonth);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  function openCancel(booking) {
    setRescheduleTarget(null);
    setCancelTarget(booking);
    setCancelledBy("MEMBER");
    setBanner(null);
  }

  async function handleCancelSubmit(event) {
    event.preventDefault();
    if (!cancelTarget) return;
    try {
      const data = await cancelBooking(cancelTarget.id, cancelledBy);
      const b = data.booking;
      setBanner({
        type: "ok",
        text: `Đã huỷ buổi #${b.id} (${b.cancelledBy}). Phí phạt: ${money(b.cancelFee)}, hoàn tiền: ${money(b.refundAmount)}.`,
      });
      setCancelTarget(null);
      await refreshList();
      await loadReport(reportMonth);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleViewHistory(booking) {
    try {
      const data = await fetchBookingDetail(booking.id);
      setHistoryDetail(data);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  return (
    <div>
      <h1>FitSlot</h1>
      <div className="meta">Quản lý đặt buổi tập với huấn luyện viên · Ngày hệ thống: {today}</div>

      {banner && <div className={`banner ${banner.type}`}>{banner.text}</div>}

      <div className="card">
        <h3>Đặt buổi tập</h3>
        <form className="form-grid" onSubmit={handleCreate}>
          <select value={form.trainerId} onChange={(e) => setForm({ ...form, trainerId: e.target.value })}>
            {trainers.map((trainer) => (
              <option key={trainer.id} value={trainer.id}>
                {trainer.name} - {CATEGORY_LABELS[trainer.category]} ({money(trainer.sessionPrice)}, {trainer.sessionMinutes} phút)
              </option>
            ))}
          </select>
          <input
            placeholder="Tên học viên"
            value={form.memberName}
            onChange={(e) => setForm({ ...form, memberName: e.target.value })}
          />
          <span />
          <label>
            Ngày tập <input type="date" value={form.sessionDate} onChange={(e) => setForm({ ...form, sessionDate: e.target.value })} />
          </label>
          <label>
            Giờ bắt đầu <input type="time" step="1800" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
          </label>
          <button type="submit">Đặt buổi</button>
        </form>
      </div>

      <div className="card">
        <div className="filter-row">
          <select value={filters.status} onChange={(e) => changeFilter("status", e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select value={filters.category} onChange={(e) => changeFilter("category", e.target.value)}>
            <option value="">Tất cả loại lớp</option>
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Huấn luyện viên</th><th>Loại</th><th>Học viên</th><th>Ngày</th><th>Giờ</th><th>Giá buổi</th><th>Đổi lịch</th><th>Huỷ / Hoàn</th><th>Trạng thái</th><th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id}>
                <td>{booking.id}</td>
                <td>{booking.trainer?.name}</td>
                <td>{CATEGORY_LABELS[booking.trainer?.category]}</td>
                <td>{booking.memberName}</td>
                <td>{booking.sessionDate}</td>
                <td>{booking.startTime} - {booking.endTime}</td>
                <td>{money(booking.price)}</td>
                <td>{booking.rescheduleCount} lần ({money(booking.rescheduleFee)})</td>
                <td>
                  {booking.status === "CANCELLED"
                    ? `${booking.cancelledBy || "-"}: phạt ${money(booking.cancelFee)}, hoàn ${money(booking.refundAmount)}`
                    : "-"}
                </td>
                <td>{STATUS_LABELS[booking.status] || booking.status}</td>
                <td>
                  {booking.status === "BOOKED" && (
                    <>
                      <button type="button" onClick={() => handleCheckIn(booking)}>Check-in</button>{" "}
                      <button type="button" className="secondary" onClick={() => openReschedule(booking)}>Đổi lịch</button>{" "}
                      <button type="button" onClick={() => openCancel(booking)}>Huỷ</button>{" "}
                    </>
                  )}
                  <button type="button" className="secondary" onClick={() => handleViewHistory(booking)}>Lịch sử</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rescheduleTarget && (
        <div className="card">
          <h3>
            Đổi lịch buổi #{rescheduleTarget.id} ({rescheduleTarget.memberName} · hiện tại:{" "}
            {rescheduleTarget.sessionDate} {rescheduleTarget.startTime})
          </h3>
          <form className="filter-row" onSubmit={handleRescheduleSubmit}>
            <input
              type="date"
              value={rescheduleForm.newDate}
              onChange={(e) => setRescheduleForm({ ...rescheduleForm, newDate: e.target.value })}
              required
            />
            <input
              type="time"
              step="1800"
              value={rescheduleForm.newStartTime}
              onChange={(e) => setRescheduleForm({ ...rescheduleForm, newStartTime: e.target.value })}
              required
            />
            <button type="submit">Xác nhận đổi</button>
            <button type="button" className="secondary" onClick={() => setRescheduleTarget(null)}>Đóng</button>
          </form>
        </div>
      )}

      {cancelTarget && (
        <div className="card">
          <h3>
            Huỷ buổi #{cancelTarget.id} ({cancelTarget.memberName} · ngày {cancelTarget.sessionDate} {cancelTarget.startTime})
          </h3>
          <form className="filter-row" onSubmit={handleCancelSubmit}>
            <select value={cancelledBy} onChange={(e) => setCancelledBy(e.target.value)}>
              <option value="MEMBER">Học viên huỷ / Vắng mặt (MEMBER)</option>
              <option value="GYM">Phòng tập huỷ (GYM)</option>
            </select>
            <button type="submit">Xác nhận huỷ</button>
            <button type="button" className="secondary" onClick={() => setCancelTarget(null)}>Đóng</button>
          </form>
        </div>
      )}

      {historyDetail && (
        <div className="card">
          <h3>Lịch sử đổi lịch — Buổi #{historyDetail.booking.id} ({historyDetail.booking.memberName})</h3>
          {historyDetail.history.length === 0 ? (
            <p>Chưa có bản ghi đổi lịch mới trong hệ thống (tổng số lần đổi: {historyDetail.booking.rescheduleCount}).</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Lần</th><th>Ngày giờ cũ</th><th>Ngày giờ mới</th><th>Phí đổi</th><th>Ngày thực hiện</th>
                </tr>
              </thead>
              <tbody>
                {historyDetail.history.map((log, idx) => (
                  <tr key={log.id}>
                    <td>{idx + 1}</td>
                    <td>{log.oldDate} {log.oldStartTime}</td>
                    <td>{log.newDate} {log.newStartTime}</td>
                    <td>{money(log.fee)}</td>
                    <td>{log.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div style={{ marginTop: "8px" }}>
            <button type="button" className="secondary" onClick={() => setHistoryDetail(null)}>Đóng lịch sử</button>
          </div>
        </div>
      )}

      <div className="card">
        <h3>Báo cáo theo tháng</h3>
        <div className="filter-row">
          <input
            type="month"
            value={reportMonth}
            onChange={(e) => setReportMonth(e.target.value)}
          />
          <button type="button" onClick={() => loadReport(reportMonth)}>Xem báo cáo</button>
        </div>
        {report && (
          <table>
            <thead>
              <tr>
                <th>Loại lớp</th><th>Số buổi đã tập (CHECKED_IN)</th><th>Số buổi bị huỷ (CANCELLED)</th><th>Doanh thu</th>
              </tr>
            </thead>
            <tbody>
              {report.categories.map((row) => (
                <tr key={row.category}>
                  <td>{CATEGORY_LABELS[row.category] || row.category}</td>
                  <td>{row.checkedInCount}</td>
                  <td>{row.cancelledCount}</td>
                  <td>{money(row.revenue)}</td>
                </tr>
              ))}
              <tr style={{ fontWeight: 700 }}>
                <td>Tổng cộng ({report.month})</td>
                <td>{report.totals.checkedInCount}</td>
                <td>{report.totals.cancelledCount}</td>
                <td>{money(report.totals.revenue)}</td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
