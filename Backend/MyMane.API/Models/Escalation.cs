using System.ComponentModel.DataAnnotations;

namespace MyMane.API.Models;

public sealed class Escalation
{
    public int Id { get; set; }

    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(4000)]
    public string? Description { get; set; }

    [MaxLength(100)]
    public string? EntityType { get; set; }

    [MaxLength(50)]
    public string? EntityId { get; set; }

    public int RaisedById { get; set; }
    public AppUser? RaisedBy { get; set; }

    public int? AssignedToId { get; set; }
    public AppUser? AssignedTo { get; set; }

    public EscalationPriority Priority { get; set; } = EscalationPriority.Normal;
    public EscalationStatus Status { get; set; } = EscalationStatus.Open;

    [MaxLength(4000)]
    public string? Resolution { get; set; }
    public DateTime? ResolvedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
