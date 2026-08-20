using System.ComponentModel.DataAnnotations;

namespace MyMane.API.Models;

public sealed class ActivityLog
{
    public int Id { get; set; }

    public int? UserId { get; set; }
    public AppUser? User { get; set; }

    [MaxLength(200)]
    public string Action { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? EntityType { get; set; }

    [MaxLength(100)]
    public string? EntityId { get; set; }

    public int? LeadId { get; set; }

    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}