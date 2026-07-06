namespace MyMane_API.Models
{
    public class PropertyUpdateDto
    {
        public int? Owner_Id { get; set; }
        public int? Property_Type_Id { get; set; }
        public int? Listing_Type_Id { get; set; }
        public PropertyStatus? Status { get; set; }
        public bool? Is_Featured { get; set; }
        public DateTime? Created_At { get; set; }
    }
}
