using System.Text.Json.Serialization;

namespace MyMane_API.Models
{
    public class PropertySearchRequestDto
    {
        public string? Q { get; set; }
        public string[]? Locations { get; set; }
        public int[]? PropertyTypes { get; set; }
        public int[]? ListingTypes { get; set; }
        public string[]? BhkTypes { get; set; }
        public bool NegotiableOnly { get; set; }
        public decimal? MinPrice { get; set; }
        public decimal? MaxPrice { get; set; }
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 12;
    }

    public class PropertySearchResponseDto
    {
        public List<PropertySearchItemDto> Items { get; set; } = new();
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalCount { get; set; }
        public List<string> Locations { get; set; } = new();
        public PriceRangeDto PriceRange { get; set; } = new();
    }

    public class PriceRangeDto
    {
        public decimal Min { get; set; }
        public decimal Max { get; set; }
    }

    public class PropertySearchItemDto
    {
        public int Id { get; set; }
        public int? Property_Type_Id { get; set; }
        public int? Listing_Type_Id { get; set; }
        public string? Title { get; set; }
        public string? Address_Line_2 { get; set; }
        public string? City { get; set; }
        public string? State { get; set; }
        public string? LocationLabel { get; set; }
        public string? Config { get; set; }
        public string? BhkLabel { get; set; }
        public decimal? Built_Up_Area { get; set; }
        public decimal? Area { get; set; }
        public decimal? Rent { get; set; }
        public decimal? Lease_Amount { get; set; }
        public decimal? Sale_Price { get; set; }
        public bool Is_Negotiable { get; set; }
        public string? Image { get; set; }

        [JsonIgnore]
        public string? SearchText { get; set; }

        [JsonIgnore]
        public decimal SortPrice { get; set; }

        [JsonIgnore]
        public DateTime Created_At { get; set; }
    }
}
