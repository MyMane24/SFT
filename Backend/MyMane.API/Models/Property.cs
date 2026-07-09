using System.ComponentModel.DataAnnotations;

namespace MyMane.API.Models;

public sealed class Property
{
    public int Id { get; set; }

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
}
