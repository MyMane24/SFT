using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("project_details")]
public sealed class ProjectDetail
{
    [Key, ForeignKey(nameof(Project))]
    public int ProjectId { get; set; }
    public Project? Project { get; set; }

    public string Dimensions { get; set; } = string.Empty;
    public string Configs { get; set; } = string.Empty;

    [MaxLength(100)]
    public string FacingAvailable { get; set; } = string.Empty;

    [MaxLength(50)]
    public string FloorsAvailable { get; set; } = string.Empty;

    [MaxLength(255)]
    public string Approvals { get; set; } = string.Empty;

    public string ApprovalIds { get; set; } = string.Empty;
}
