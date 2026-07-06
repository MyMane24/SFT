namespace MyMane_API.Models
{
    public class PropertyWithPricingDto
    {
        public int Owner_Id { get; set; }
        public int Property_Type_Id { get; set; }
        public int Listing_Type_Id { get; set; }

        public decimal? Rent { get; set; }
        public decimal? Deposit { get; set; }
        public decimal? Lease_Amount { get; set; }
        public int? Lease_Duration { get; set; }
        public decimal? Sale_Price { get; set; }
        public bool is_negotiable { get; set; } // Make sure this exists
    }
}