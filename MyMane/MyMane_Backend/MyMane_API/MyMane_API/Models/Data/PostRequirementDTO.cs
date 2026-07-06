using System.ComponentModel.DataAnnotations;
using MyMane_API.Models;

namespace MyMane_API.Models.DTOs
{
    public class PostRequirementDTO
    {
        public int? User_Id { get; set; }
        public string? Guest_Name { get; set; }
        public string? Guest_Phone { get; set; }

        [Required]
        public PropertyTypeEnum Property_Type { get; set; }

        [Required]
        public ListingTypeEnum Listing_Type { get; set; }

        public string? BHK { get; set; }
        public string? Food_Preference { get; set; }
        public string? Floor_Preference { get; set; }
        public string? Loan_Required { get; set; }
        public decimal? Min_Area { get; set; }
        public decimal? Max_Area { get; set; }

        [Required]
        public string Location { get; set; } = string.Empty;

        public decimal Min_Budget { get; set; }
        public decimal Max_Budget { get; set; }
        public decimal? Lease_Amount { get; set; }
        public string? Description { get; set; }
        public string? PlotSize { get; set; }
        public decimal? PlotLength { get; set; }
        public decimal? PlotWidth { get; set; }
        public decimal? AgriValue { get; set; }
        public string? AgriUnit { get; set; }
        public decimal? LandValue { get; set; }
        public string? LandUnit { get; set; }
        public string? LandSize { get; set; }
        public bool? IndustrialUse { get; set; }
    }
}