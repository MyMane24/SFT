namespace MyMane_API.Models.Admin
{
    public class AdminOverview
    {
        public int TotalProperties { get; set; }
        public int ApprovedProperties { get; set; }
        public int PendingProperties { get; set; }
        public int RejectedProperties { get; set; }
        public int SoldProperties { get; set; }
        public int DraftProperties { get; set; }

        public int TotalUsers { get; set; }
        public int Buyers { get; set; }
        public int Sellers { get; set; }

        public int NewListingsLast30Days { get; set; }
    }
}
