namespace MyMane_API.Models.Admin
{
    public class TrendMetric
    {
        public int Current { get; set; }
        public int Previous { get; set; }
        public int Delta { get; set; }
        public double? PercentChange { get; set; }
    }
}
