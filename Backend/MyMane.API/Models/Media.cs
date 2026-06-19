using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("media")]
public sealed class Media
{
    public int Id { get; set; }

    public int? PropertyId { get; set; }
    public PublicProperty? Property { get; set; }

    public int? BlogId { get; set; }
    public Blog? Blog { get; set; }

    public int? ProjectId { get; set; }
    public Project? Project { get; set; }

    [Required]
    public string Url { get; set; } = string.Empty;

    [Required]
    public MediaType MediaType { get; set; }

    public bool IsPrimary { get; set; }

    [MaxLength(50)]
    public string? WhatsAppCode { get; set; }

    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
}
