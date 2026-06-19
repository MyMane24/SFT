using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("property_preferences")]
public sealed class PropertyPreference
{
    public int PropertyId { get; set; }
    [ForeignKey(nameof(PropertyId))]
    public PublicProperty? Property { get; set; }

    public int PreferenceId { get; set; }
    [ForeignKey(nameof(PreferenceId))]
    public Preference? Preference { get; set; }
}
