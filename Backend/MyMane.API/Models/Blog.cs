using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("blogs")]
public sealed class Blog
{
    public int Id { get; set; }

    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string Content { get; set; } = string.Empty;

    [MaxLength(120)]
    public string? AuthorName { get; set; }

    [MaxLength(1000)]
    public string? HeroImageUrl { get; set; }

    public DateTime PostDate { get; set; } = DateTime.UtcNow;

    public int? AuthorId { get; set; }
    public AppUser? Author { get; set; }

    public DateTime PublishDate { get; set; } = DateTime.UtcNow;
    public DateTime LastUpdated { get; set; } = DateTime.UtcNow;
}
