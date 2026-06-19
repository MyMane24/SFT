using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("projects")]
public sealed class Project
{
    public int Id { get; set; }

    public int? LocationId { get; set; }
    public Location? Location { get; set; }

    [MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(100)]
    public string BuilderName { get; set; } = string.Empty;

    [Required]
    public ProjectType Type { get; set; }

    public bool? Water { get; set; }
    public bool? Electricity { get; set; }
}
