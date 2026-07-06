using System.Text.Json.Serialization;

namespace MyMane_API.Models.Data
{
    public class DraftRequestDto
    {
        public int? DraftId { get; set; } // Null for first step
        public int OwnerId { get; set; }
        public string? CurrentStep { get; set; }
        public PropertyDraftData Data { get; set; } = null!;
    }

    // This class mirrors all fields from ALL your pages
    public class PropertyDraftData
    {
        // Step 1: Basic
        public string PropertyTypeName { get; set; } = default!;// "house_flat"
        public string ListingTypeName { get; set; } = default!;// "rent"
        public decimal? Rent { get; set; }
        public decimal? Deposit { get; set; }
        public decimal? SalePrice { get; set; }
        public decimal? LeaseAmount { get; set; }
        public int? LeaseDuration { get; set; }
        public bool IsNegotiable { get; set; }

        // Step 2: Details
        public string? Title { get; set; }
        public string? Description { get; set; }
        public string? Config { get; set; }
        public int? Bedrooms { get; set; }
        public int? Bathrooms { get; set; }
        public int? Floor { get; set; }
        public decimal? Area { get; set; } // Built_Up_Area or Area
        public decimal? CarpetArea { get; set; }
        public decimal? Length { get; set; }
        public decimal? Width { get; set; }
        public string? Facing { get; set; }
        public string? Furnishing { get; set; }
        public string? Parking { get; set; }
        public string? WaterSource { get; set; }
        public int? LockInPeriod { get; set; }
        public DateTime? AvailableFrom { get; set; }
        public DateTime? YearBuilt { get; set; }

        // PG Specific
        public PgTypeEnum? PgType { get; set; } // boys/girls
        public string? SharingTypes { get; set; }
        public string? WashroomType { get; set; }
        public bool? FoodIncluded { get; set; }
        public string? GateClosingTime { get; set; }
        public string? RentForType { get; set; }

        // Commercial Specific
        public bool? Electricity { get; set; }

        // Step 2b: Location Data
        public string? AddressLine1 { get; set; }
        public string? AddressLine2 { get; set; }
        public string? City { get; set; }
        public string? State { get; set; }
        public string? PinCode { get; set; }
        public string? Country { get; set; }

        // Step 3: Map
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
        public string? LocationName { get; set; }
        public string? FullMapAddress { get; set; }

        // Step 4: Preferences & Amenities
        public List<int> AmenityIds { get; set; } = new List<int>();
        public List<int> PreferenceIds { get; set; } = new List<int>();

        // Step 5: Media
        public List<string> MediaUrls { get; set; } = new List<string>();
    }
}