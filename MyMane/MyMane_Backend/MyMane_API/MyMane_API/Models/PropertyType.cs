using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public enum PropertyTypeEnum
    {
        house,
        flat,
        pg,
        shop,
        plot,
        land,
        agricultural
    }
    public class PropertyType
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public PropertyTypeEnum Name { get; set; }
    }
}
