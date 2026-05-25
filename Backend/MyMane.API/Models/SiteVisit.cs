using System.ComponentModel.DataAnnotations;

namespace MyMane.API.Models;

public sealed class SiteVisit
{
    public int Id { get; set; }

    public int? PropertyId { get; set; }
    public Property? Property { get; set; }

    public int? LeadId { get; set; }
    public Lead? Lead { get; set; }

    public int? FieldAssociateId { get; set; }
    public AppUser? FieldAssociate { get; set; }

    public DateTime ScheduledAt { get; set; }

    public SiteVisitStatus Status { get; set; } = SiteVisitStatus.Scheduled;

    [MaxLength(2000)]
    public string? Remarks { get; set; }

    public decimal? Latitude { get; set; }
    public decimal? Longitude { get; set; }

    public DateTime? CompletedAt { get; set; }
}