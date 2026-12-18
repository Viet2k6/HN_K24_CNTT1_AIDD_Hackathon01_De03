package com.fitslot.controller;

import com.fitslot.dto.MonthlyReportResponse;
import com.fitslot.service.ReportService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
  private final ReportService reportService;

  public ReportController(ReportService reportService) {
    this.reportService = reportService;
  }

  @GetMapping("/monthly")
  public MonthlyReportResponse getMonthlyReport(@RequestParam(required = false) String month) {
    return reportService.getMonthlyReport(month);
  }
}
