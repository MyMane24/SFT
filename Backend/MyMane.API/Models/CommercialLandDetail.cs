using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("commercial_land_details")]
public sealed class CommercialLandDetail
{
    [Key, ForeignKey(nameof(Property))]
    public int PropertyId { get; set; }
    public PublicProperty? Property { get; set; }

    public int? LocationId { get; set; }
    public Location? Location { get; set; }

    public decimal? Area { get; set; }
    public decimal? Length { get; set; }
    public decimal? Width { get; set; }

    [MaxLength(50)]
    public string? Facing { get; set; }

    public int? LockInPeriod { get; set; }
    public string? WaterSource { get; set; }
    public bool? Electricity { get; set; }

    public DateTime? AvailableFrom { get; set; }
    public string? Description { get; set; }
}
