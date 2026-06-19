using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("property_types")]
public sealed class PublicPropertyType
{
    public int Id { get; set; }

    [Required]
    public PropertyTypeName Name { get; set; }

    public ICollection<PublicProperty> Properties { get; set; } = new List<PublicProperty>();
}
