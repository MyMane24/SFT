using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public class PropertyPreference
    {
        public int Property_Id { get; set; }

        [ForeignKey("Property_Id")]
        public Property? Property { get; set; }

        public int PreferenceId { get; set; }
        [ForeignKey("PreferenceId")]
        public Preference? Preference { get; set; }
    }
}
