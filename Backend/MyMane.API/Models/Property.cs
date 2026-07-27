using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("properties")]
public sealed class Property
{
    public int Id { get; set; }

    // ─── CRM Fields ──────────────────────────────────────────────
    [Required, MaxLength(30)]
    public string PropertyCode { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string OwnerName { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string OwnerMobile { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string Type { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string Locality { get; set; } = string.Empty;

    public decimal Price { get; set; }
    public int? Bedrooms { get; set; }
    public decimal? AreaSqFt { get; set; }

    [MaxLength(1000)]
    public string? Description { get; set; }

    [MaxLength(500)]
    public string? ExactAddress { get; set; }

    public decimal? Latitude { get; set; }
    public decimal? Longitude { get; set; }

    public int UrgencyScore { get; set; }
    public bool IsPublished { get; set; }

    public bool IsCrystalClearTitle { get; set; }

    public decimal? ListingFee { get; set; }
    public bool ListingFeePaid { get; set; }
    public DateTime? FeePaymentDate { get; set; }

    public DateTime? OwnerOfficeVisitScheduledAt { get; set; }
    public DateTime? OwnerOfficeVisitCompletedAt { get; set; }

    public int? VerifiedById { get; set; }
    public AppUser? VerifiedBy { get; set; }
    public DateTime? VerifiedAt { get; set; }

    public PropertyStatus Status { get; set; } = PropertyStatus.Draft;

    public ICollection<PropertyEvaluation> Evaluations { get; set; } = new List<PropertyEvaluation>();

    public int? DocumentSubmissionId { get; set; }
    public DocumentSubmission? DocumentSubmission { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<SiteVisitProperty> SiteVisitProperties { get; set; } = new List<SiteVisitProperty>();

    // ─── Public Website Fields ───────────────────────────────────
    public int? OwnerId { get; set; }
    public AppUser? Owner { get; set; }

    public int? PropertyTypeId { get; set; }
    public PublicPropertyType? PropertyType { get; set; }

    public int? ListingTypeId { get; set; }
    public PublicListingType? ListingType { get; set; }

    public bool IsFeatured { get; set; }

    // ─── Public Detail Navigation Properties ─────────────────────
    public HouseFlatDetail? HouseFlatDetail { get; set; }
    public ShopDetail? ShopDetail { get; set; }
    public CommercialLandDetail? CommercialLandDetail { get; set; }
    public PgDetail? PgDetail { get; set; }
    public PublicPropertyPricing? Pricing { get; set; }

    public ICollection<PropertyAmenity> PropertyAmenities { get; set; } = new List<PropertyAmenity>();
    public ICollection<PropertyPreference>? PropertyPreferences { get; set; }
}
