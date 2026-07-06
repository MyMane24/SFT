using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public enum PropertyStatus
    {
        Pending = 0,
        Approved = 1,
        Rejected = 2,
        Sold = 3
    }
    public class Property
    {
        [Key]
        public int Id { get; set; }

        [ForeignKey("Owner")]
        public int? Owner_Id { get; set; }
        public Users Owner { get; set; } = null!;

        [ForeignKey("PropertyType")]
        public int? Property_Type_Id { get; set; }
        public PropertyType PropertyType { get; set; } = null!;

        [ForeignKey("ListingType")]
        public int? Listing_Type_Id { get; set; }
        public ListingType ListingType { get; set; } = null!;
        public PropertyStatus Status { get; set; } = PropertyStatus.Pending;
        public bool Is_Featured { get; set; } = false;
        public DateTime Created_At { get; set; } = DateTime.UtcNow;

        public ICollection<PropertyAmenity> PropertyAmenities { get; set; } = new List<PropertyAmenity>();
        public ICollection<PropertyPreference>? PropertyPreferences { get; set; }
    }
}
