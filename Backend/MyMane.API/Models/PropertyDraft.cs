using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("property_drafts")]
public sealed class PropertyDraft
{
    public int Id { get; set; }
    public int OwnerId { get; set; }
    public string? CurrentStep { get; set; }
    public string? PropertyTypeName { get; set; }
    public string? ListingTypeName { get; set; }
    public string? DraftData { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
