using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public class ProjectAmenity
    {
        [Key, Column(Order = 0)]
        [ForeignKey("Project")]
        public int Project_Id { get; set; }
        public Project Project { get; set; } = null!;

        [Key, Column(Order = 1)]
        [ForeignKey("Amenity")]
        public int Amenity_Id { get; set; }
        public Amenity Amenity { get; set; } = null!;
    }
}
