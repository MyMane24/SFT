using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public enum ListingTypeEnum
    {
        rent,
        buy,
        lease
    }
    public class ListingType
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public ListingTypeEnum Name { get; set; }
    }
}
