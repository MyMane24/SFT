using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("preferences")]
public sealed class Preference
{
    public int PreferenceId { get; set; }

    [Required]
    public PreferenceCategory Category { get; set; }

    [Required, MaxLength(50)]
    public string Value { get; set; } = string.Empty;

    public ICollection<PropertyPreference>? PropertyPreferences { get; set; }
}
