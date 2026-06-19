using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("reviews")]
public sealed class Review
{
    public int Id { get; set; }

    public int? PropertyId { get; set; }
    public PublicProperty? Property { get; set; }

    public int? ProjectId { get; set; }
    public Project? Project { get; set; }

    [Required]
    public int ReviewerId { get; set; }
    [ForeignKey(nameof(ReviewerId))]
    public AppUser? Reviewer { get; set; }

    [Range(1, 5)]
    public int Rating { get; set; }

    public string Comment { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
