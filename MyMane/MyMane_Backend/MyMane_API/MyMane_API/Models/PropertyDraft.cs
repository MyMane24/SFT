using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane_API.Models
{
    public class PropertyDraft
    {
        public int Id { get; set; }
        public int Owner_Id { get; set; }
        public string? Current_Step { get; set; }
        public string? Property_Type_Name { get; set; } = default!;
        public string? Listing_Type_Name { get; set; } = default!;
        public string? Draft_Data { get; set; }
        public DateTime Created_At { get; set; }
        public DateTime Updated_At { get; set; }
    }

}