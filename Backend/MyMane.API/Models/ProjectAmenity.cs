using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("project_amenities")]
public sealed class ProjectAmenity
{
    public int ProjectId { get; set; }
    [ForeignKey(nameof(ProjectId))]
    public Project? Project { get; set; }

    public int AmenityId { get; set; }
    [ForeignKey(nameof(AmenityId))]
    public Amenity? Amenity { get; set; }
}
