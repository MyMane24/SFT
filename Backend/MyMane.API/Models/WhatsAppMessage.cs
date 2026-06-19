using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("whatsapp_messages")]
public sealed class WhatsAppMessage
{
    public int Id { get; set; }

    [Required, MaxLength(20)]
    public string PhoneNumber { get; set; } = string.Empty;

    public int? UserId { get; set; }
    public int? PropertyId { get; set; }

    [Required, MaxLength(10)]
    public string Direction { get; set; } = string.Empty;

    [Required, MaxLength(50)]
    public string MessageType { get; set; } = string.Empty;

    [Required]
    public string MessageBody { get; set; } = string.Empty;

    [Required, MaxLength(255)]
    public string WaMessageId { get; set; } = string.Empty;

    public bool IsRead { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
