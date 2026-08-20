using System.ComponentModel.DataAnnotations;

namespace MyMane.API.Models;

public enum FollowUpOutcome
{
    Pending = 0,
    Called = 1,
    NoAnswer = 2,
    Rescheduled = 3,
    NotCalled = 4,
}

public sealed class FollowUp
{
    public int Id { get; set; }

    public int LeadId { get; set; }
    public Lead? Lead { get; set; }

    public int ScheduledByUserId { get; set; }
    public AppUser? ScheduledByUser { get; set; }

    public DateTime ScheduledFor { get; set; }

    public DateTime? CompletedAt { get; set; }

    public FollowUpOutcome Outcome { get; set; } = FollowUpOutcome.Pending;

    [MaxLength(500)]
    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
