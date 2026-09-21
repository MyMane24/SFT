using System.ComponentModel.DataAnnotations;

namespace MyMane.API.Models;

public sealed class Lead
{
    public int Id { get; set; }

    [Required, MaxLength(30)]
    public string LeadNumber { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string MobileNumber { get; set; } = string.Empty;

    [MaxLength(200)]
    public string? Email { get; set; }

    [MaxLength(100)]
    public string? City { get; set; }

    public decimal? Budget { get; set; }

    [MaxLength(10)]
    public string? ApartmentType { get; set; }

    public RequirementType RequirementType { get; set; }

    public LeadType LeadType { get; set; } = LeadType.Buyer;

    public LeadQuality? Quality { get; set; }

    [MaxLength(100)]
    public string? SourceChannel { get; set; }

    [MaxLength(100)]
    public string? CampaignId { get; set; }

    [MaxLength(100)]
    public string? AdSource { get; set; }

    [MaxLength(400)]
    public string? UtmData { get; set; }

    public int? AssignedToUserId { get; set; }
    public AppUser? AssignedToUser { get; set; }

    public int? InventorySlNo { get; set; }

    public bool IsImported { get; set; }

    public LeadStatus Status { get; set; } = LeadStatus.NewLead;

    public DateTime? FollowUpDate { get; set; }

    public DateTime? LastFollowUpCompletedAt { get; set; }

    [MaxLength(2000)]
    public string? Notes { get; set; }

    [MaxLength(8000)]
    public string? WizardData { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<SiteVisit> SiteVisits { get; set; } = new List<SiteVisit>();
    public ICollection<FollowUp> FollowUps { get; set; } = new List<FollowUp>();
}
