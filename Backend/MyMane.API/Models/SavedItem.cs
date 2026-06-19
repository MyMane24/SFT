using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("saved_items")]
public sealed class SavedItem
{
    public int Id { get; set; }

    public int UserId { get; set; }
    [ForeignKey(nameof(UserId))]
    public AppUser? User { get; set; }

    public int PropertyId { get; set; }
    [ForeignKey(nameof(PropertyId))]
    public PublicProperty? Property { get; set; }

    public int? BlogId { get; set; }
    [ForeignKey(nameof(BlogId))]
    public Blog? Blog { get; set; }

    public int? ProjectId { get; set; }
    [ForeignKey(nameof(ProjectId))]
    public Project? Project { get; set; }

    public DateTime SavedAt { get; set; } = DateTime.UtcNow;
}
