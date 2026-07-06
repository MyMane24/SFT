using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane_API.Models
{
    [Table("property_requirements")]
    public class PropertyRequirement
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Column("user_id")]
        public int? User_Id { get; set; }

        [ForeignKey("User_Id")]
        public Users? User { get; set; }

        [Column("guest_name")]
        [MaxLength(100)]
        public string? Guest_Name { get; set; }

        [Column("guest_phone")]
        [MaxLength(20)]
        public string? Guest_Phone { get; set; }

        [Required]
        [Column("property_type")]
        public PropertyTypeEnum Property_Type { get; set; }

        [Required]
        [Column("listing_type")]
        public ListingTypeEnum Listing_Type { get; set; }

        [Column("bhk")]
        [MaxLength(20)]
        public string? BHK { get; set; }

        [Column("food_preference")]
        [MaxLength(10)]
        public string? Food_Preference { get; set; }

        [Column("floor_preference")]
        [MaxLength(10)]
        public string? Floor_Preference { get; set; }

        [Column("loan_required")]
        [MaxLength(10)]
        public string? Loan_Required { get; set; }

        [Column("min_area")]
        public decimal? Min_Area { get; set; }

        [Column("max_area")]
        public decimal? Max_Area { get; set; }

        [Required]
        [Column("location")]
        [MaxLength(200)]
        public string Location { get; set; } = string.Empty;

        [Column("min_budget")]
        public decimal Min_Budget { get; set; }

        [Column("max_budget")]
        public decimal Max_Budget { get; set; }

        [Column("lease_amount")]
        public decimal? Lease_Amount { get; set; }

        [Column("description")]
        [MaxLength(500)]
        public string? Description { get; set; }

        [Column("created_at")]
        public DateTime Created_At { get; set; } = DateTime.UtcNow;

        [Column("is_fulfilled")]
        public bool Is_Fulfilled { get; set; } = false;

        [Column("plot_size")]
        [MaxLength(20)]
        public string? PlotSize { get; set; }

        [Column("plot_length")]
        public decimal? PlotLength { get; set; }

        [Column("plot_width")]
        public decimal? PlotWidth { get; set; }

        [Column("agri_value")]
        public decimal? AgriValue { get; set; }

        [Column("agri_unit")]
        [MaxLength(10)]
        public string? AgriUnit { get; set; }

        [Column("land_value")]
        public decimal? LandValue { get; set; }

        [Column("land_unit")]
        [MaxLength(10)]
        public string? LandUnit { get; set; }

        [Column("land_size")]
        [MaxLength(20)]
        public string? LandSize { get; set; }

        [Column("industrial_use")]
        public bool? IndustrialUse { get; set; }
    }
}