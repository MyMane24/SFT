using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("whatsapp_conversation_states")]
public sealed class WhatsAppConversationState
{
    public int Id { get; set; }

    [Required, MaxLength(20)]
    public string Phone { get; set; } = string.Empty;

    [MaxLength(50)]
    public string Step { get; set; } = "idle";

    [MaxLength(100)]
    public string? CollectedPropertyType { get; set; }

    [MaxLength(50)]
    public string? CollectedListingType { get; set; }

    [MaxLength(255)]
    public string? CollectedLocation { get; set; }

    [MaxLength(100)]
    public string? CollectedBudget { get; set; }

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
