using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("property_amenities")]
public sealed class PropertyAmenity
{
    public int PropertyId { get; set; }
    [ForeignKey(nameof(PropertyId))]
    public PublicProperty? Property { get; set; }

    public int AmenityId { get; set; }
    [ForeignKey(nameof(AmenityId))]
    public Amenity? Amenity { get; set; }
}
