package com.fitslot.service;

import com.fitslot.dto.MonthlyReportResponse;
import com.fitslot.dto.MonthlyReportResponse.CategoryReport;
import com.fitslot.dto.MonthlyReportResponse.ReportTotals;
import com.fitslot.exception.ApiException;
import com.fitslot.model.Booking;
import com.fitslot.model.BookingStatus;
import com.fitslot.model.ClassCategory;
import com.fitslot.repository.BookingRepository;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class ReportService {
  private final BookingRepository bookingRepository;

  public ReportService(BookingRepository bookingRepository) {
    this.bookingRepository = bookingRepository;
  }

  public MonthlyReportResponse getMonthlyReport(String rawMonth) {
    if (rawMonth == null || !rawMonth.trim().matches("^\\d{4}-\\d{2}$")) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "month must be in YYYY-MM format (e.g. 2026-11)");
    }
    String trimmed = rawMonth.trim();
    YearMonth ym;
    try {
      ym = YearMonth.parse(trimmed);
    } catch (DateTimeParseException ex) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid month: " + trimmed);
    }

    LocalDate start = ym.atDay(1);
    LocalDate end = ym.atEndOfMonth();
    List<Booking> bookings = bookingRepository.findBySessionDateBetween(start, end);

    Map<ClassCategory, int[]> stats = new EnumMap<>(ClassCategory.class);
    for (ClassCategory category : ClassCategory.values()) {
      stats.put(category, new int[3]); // [checkedInCount, cancelledCount, revenue]
    }

    for (Booking booking : bookings) {
      BookingStatus status = booking.getStatus();
      if (status != BookingStatus.CHECKED_IN && status != BookingStatus.CANCELLED) {
        continue;
      }
      int[] bucket = stats.get(booking.getTrainer().getCategory());
      if (status == BookingStatus.CHECKED_IN) {
        bucket[0] += 1;
      } else {
        bucket[1] += 1;
      }
      bucket[2] += booking.getPrice() + booking.getRescheduleFee() - booking.getRefundAmount();
    }

    List<CategoryReport> categoryReports = new ArrayList<>();
    int totalCheckedIn = 0;
    int totalCancelled = 0;
    int totalRevenue = 0;

    for (ClassCategory category : List.of(ClassCategory.YOGA, ClassCategory.BOXING, ClassCategory.FITNESS)) {
      int[] bucket = stats.get(category);
      categoryReports.add(new CategoryReport(category, bucket[0], bucket[1], bucket[2]));
      totalCheckedIn += bucket[0];
      totalCancelled += bucket[1];
      totalRevenue += bucket[2];
    }

    return new MonthlyReportResponse(
        trimmed, categoryReports, new ReportTotals(totalCheckedIn, totalCancelled, totalRevenue));
  }
}
