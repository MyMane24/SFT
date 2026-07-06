namespace MyMane_API.Models.Admin
{
    public class AdminPropertyList
    {
        public int Id { get; set; }
        public int? OwnerId { get; set; }
        public string PropertyType { get; set; } = string.Empty;
        public string ListingType { get; set; } = string.Empty;
        public PropertyStatus Status { get; set; }
        public bool IsFeatured { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
