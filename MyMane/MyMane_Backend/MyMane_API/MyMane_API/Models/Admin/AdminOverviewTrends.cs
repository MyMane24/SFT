using System;

namespace MyMane_API.Models.Admin
{
    public class AdminOverviewTrends
    {
        public DateTime PeriodStart { get; set; }
        public DateTime PeriodEnd { get; set; }
        public DateTime PreviousPeriodStart { get; set; }
        public DateTime PreviousPeriodEnd { get; set; }

        public TrendMetric TotalProperties { get; set; } = null!;
        public TrendMetric PendingApprovals { get; set; } = null!;
        public TrendMetric TotalUsers { get; set; } = null!;
        public TrendMetric Approved { get; set; } = null!;
        public TrendMetric Rejected { get; set; } = null!;
        public TrendMetric Sold { get; set; } = null!;
        public TrendMetric Draft { get; set; } = null!;
    }
}
