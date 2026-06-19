using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("property_requirements")]
public sealed class PropertyRequirement
{
    public int Id { get; set; }

    public int? UserId { get; set; }
    [ForeignKey(nameof(UserId))]
    public AppUser? User { get; set; }

    [MaxLength(100)]
    public string? GuestName { get; set; }

    [MaxLength(20)]
    public string? GuestPhone { get; set; }

    [Required]
    public PropertyTypeName PropertyType { get; set; }

    [Required]
    public ListingTypeName ListingType { get; set; }

    [MaxLength(20)]
    public string? BHK { get; set; }

    [MaxLength(10)]
    public string? FoodPreference { get; set; }

    [MaxLength(10)]
    public string? FloorPreference { get; set; }

    [MaxLength(10)]
    public string? LoanRequired { get; set; }

    public decimal? MinArea { get; set; }
    public decimal? MaxArea { get; set; }

    [Required, MaxLength(200)]
    public string Location { get; set; } = string.Empty;

    public decimal MinBudget { get; set; }
    public decimal MaxBudget { get; set; }

    public decimal? LeaseAmount { get; set; }

    [MaxLength(500)]
    public string? Description { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public bool IsFulfilled { get; set; }

    [MaxLength(20)]
    public string? PlotSize { get; set; }

    public decimal? PlotLength { get; set; }
    public decimal? PlotWidth { get; set; }
    public decimal? AgriValue { get; set; }

    [MaxLength(10)]
    public string? AgriUnit { get; set; }

    public decimal? LandValue { get; set; }

    [MaxLength(10)]
    public string? LandUnit { get; set; }

    [MaxLength(20)]
    public string? LandSize { get; set; }

    public bool? IndustrialUse { get; set; }
}
