using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("activity_logs")]
public sealed class LegacyActivityLog
{
    public int Id { get; set; }

    [MaxLength(100)]
    public string Type { get; set; } = "General";

    [MaxLength(500)]
    public string Message { get; set; } = string.Empty;

    public int? UserId { get; set; }
    public int? PropertyId { get; set; }

    [MaxLength(30)]
    public string? PhoneNumber { get; set; }

    public bool IsRead { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
