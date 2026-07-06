using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public enum PreferenceCategory
    {
        Tenant,
        Food
    }

    public class Preference
    {
        [Key]
        public int PreferenceId { get; set; }

        [Required]
        public PreferenceCategory Category { get; set; }

        [Required]
        [MaxLength(50)]
        public string Value { get; set; } = string.Empty;

        public ICollection<PropertyPreference>? PropertyPreferences { get; set; }
    }

}
