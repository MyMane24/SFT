using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{

    public class HouseFlatDetail
    {
        [Key, ForeignKey("Property")]
        public int Property_Id { get; set; }

        [ForeignKey("Locations")]
        public int? Location_Id { get; set; }

        [MaxLength(20)]
        public string? Config { get; set; }

        public int? Bedrooms { get; set; }

        public int? Bathrooms { get; set; }

        public decimal? Built_Up_Area { get; set; }
        
        public decimal? Carpet_Area { get; set; }

        [MaxLength(50)]
        public string? Facing { get; set; }
        public int? Floor { get; set; }

        [MaxLength(100)]
        public string? Furnishing { get; set; }

        public int? Lock_In_Period { get; set; }

        [MaxLength(100)]
        public string? Water_Source { get; set; }

        public string? Parking { get; set; }

        [MaxLength(255)]
        public string? Title { get; set; }

        public DateTime? Available_From { get; set; }

        public DateTime? Year_Built { get; set; }

        public string? Description { get; set; }

        // Navigation property
        public virtual Locations? Locations { get; set; }

    }
}
