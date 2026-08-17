using System.ComponentModel.DataAnnotations;

namespace MyMane.API.Models;

public sealed class SiteVisit
{
    public int Id { get; set; }

    public int? LeadId { get; set; }
    public Lead? Lead { get; set; }

    public int? FieldAssociateId { get; set; }
    public AppUser? FieldAssociate { get; set; }

    public DateTime ScheduledAt { get; set; }

    public int DurationMinutes { get; set; } = 60;

    [MaxLength(500)]
    public string? MeetingPoint { get; set; }

    public int? AssignedById { get; set; }
    public AppUser? AssignedBy { get; set; }

    public DateTime? AssignedAt { get; set; }

    public SiteVisitStatus Status { get; set; } = SiteVisitStatus.Assigned;

    [MaxLength(2000)]
    public string? Remarks { get; set; }

    public decimal? Latitude { get; set; }
    public decimal? Longitude { get; set; }

    public DateTime? CompletedAt { get; set; }

    public DateTime? CancelledAt { get; set; }

    [MaxLength(500)]
    public string? CancellationReason { get; set; }

    [MaxLength(500)]
    public string? ClientReaction { get; set; }

    [MaxLength(2000)]
    public string? Feedback { get; set; }

    public int? ClientRating { get; set; }

    public DateTime? FeedbackSubmittedAt { get; set; }

    public int? RescheduledFromId { get; set; }
    public SiteVisit? RescheduledFrom { get; set; }

    public ICollection<SiteVisitProperty> SiteVisitProperties { get; set; } = new List<SiteVisitProperty>();
}