using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane_API.Models
{
    public class Project
    {
        public enum ProjectType
        {
            layout,
            apartment
        }
        [Key]
        public int Id { get; set; }

        [ForeignKey("Locations")]
        public int? Locations_Id { get; set; }

        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(100)]
        public string Builder_Name { get; set; } = string.Empty;

        [Required]
        public ProjectType Type { get; set; }

        public bool? Water { get; set; }

        public bool? Electricity { get; set; }

        // Navigation property
        public virtual Locations Locations { get; set; } = null!;
    }
}
