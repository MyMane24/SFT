using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("visits")]
public sealed class Visit
{
    public int Id { get; set; }

    [Required, MaxLength(500)]
    public string PageUrl { get; set; } = string.Empty;

    [MaxLength(45)]
    public string? IpAddress { get; set; }

    public int? UserId { get; set; }

    public DateTime VisitedAt { get; set; } = DateTime.UtcNow;
}
