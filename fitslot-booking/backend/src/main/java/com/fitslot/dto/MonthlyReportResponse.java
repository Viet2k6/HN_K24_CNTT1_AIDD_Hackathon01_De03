package com.fitslot.dto;

import com.fitslot.model.ClassCategory;
import java.util.List;

public class MonthlyReportResponse {
  private String month;
  private List<CategoryReport> categories;
  private ReportTotals totals;

  public MonthlyReportResponse(String month, List<CategoryReport> categories, ReportTotals totals) {
    this.month = month;
    this.categories = categories;
    this.totals = totals;
  }

  public String getMonth() { return month; }
  public List<CategoryReport> getCategories() { return categories; }
  public ReportTotals getTotals() { return totals; }

  public static class CategoryReport {
    private ClassCategory category;
    private int checkedInCount;
    private int cancelledCount;
    private int revenue;

    public CategoryReport(ClassCategory category, int checkedInCount, int cancelledCount, int revenue) {
      this.category = category;
      this.checkedInCount = checkedInCount;
      this.cancelledCount = cancelledCount;
      this.revenue = revenue;
    }

    public ClassCategory getCategory() { return category; }
    public int getCheckedInCount() { return checkedInCount; }
    public int getCancelledCount() { return cancelledCount; }
    public int getRevenue() { return revenue; }
  }

  public static class ReportTotals {
    private int checkedInCount;
    private int cancelledCount;
    private int revenue;

    public ReportTotals(int checkedInCount, int cancelledCount, int revenue) {
      this.checkedInCount = checkedInCount;
      this.cancelledCount = cancelledCount;
      this.revenue = revenue;
    }

    public int getCheckedInCount() { return checkedInCount; }
    public int getCancelledCount() { return cancelledCount; }
    public int getRevenue() { return revenue; }
  }
}
