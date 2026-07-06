using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public class PropertyAmenity
    {
        public int Property_Id { get; set; }
        [ForeignKey("Property_Id")]
        public Property? Property { get; set; }
        public int Amenity_Id { get; set; }

        [ForeignKey("Amenity_Id")]
        public Amenity? Amenity { get; set; }

    }
}
