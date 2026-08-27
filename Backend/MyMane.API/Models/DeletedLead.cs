using System.ComponentModel.DataAnnotations;

namespace MyMane.API.Models;

public sealed class DeletedLead
{
    public int Id { get; set; }

    public int OriginalLeadId { get; set; }

    [MaxLength(30)]
    public string LeadNumber { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(20)]
    public string MobileNumber { get; set; } = string.Empty;

    [MaxLength(200)]
    public string? Email { get; set; }

    [MaxLength(100)]
    public string? City { get; set; }

    public decimal? Budget { get; set; }

    [MaxLength(10)]
    public string? ApartmentType { get; set; }

    public int RequirementType { get; set; }

    public int LeadType { get; set; }

    public int? Quality { get; set; }

    [MaxLength(100)]
    public string? SourceChannel { get; set; }

    public int? AssignedToUserId { get; set; }

    public int Status { get; set; }

    public DateTime? FollowUpDate { get; set; }

    [MaxLength(2000)]
    public string? Notes { get; set; }

    [MaxLength(8000)]
    public string? WizardData { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime DeletedAt { get; set; } = DateTime.UtcNow;

    public int? DeletedByUserId { get; set; }
}
