using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("lead_drafts")]
public sealed class LeadDraft
{
    public int Id { get; set; }

    public int OwnerId { get; set; }

    [Required]
    public string Name { get; set; } = string.Empty;

    [Required]
    public string MobileNumber { get; set; } = string.Empty;

    public int CurrentStep { get; set; }

    public string? DraftData { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
