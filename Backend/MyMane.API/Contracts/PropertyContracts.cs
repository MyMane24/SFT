using MyMane.API.Models;

namespace MyMane.API.Contracts;

public sealed record PropertyRequest(
    string OwnerName,
    string OwnerMobile,
    string Type,
    string Locality,
    decimal Price,
    int? Bedrooms,
    decimal? AreaSqFt,
    string? Description,
    string? ExactAddress,
    decimal? Latitude,
    decimal? Longitude,
    int UrgencyScore);

public sealed record PropertyStatusRequest(bool IsPublished, string Status);

public sealed record PropertyEvaluationRequest(
    int PropertyId,
    int LocationConnectivityScore,
    int LocalityDemandScore,
    int PropertyTypeMarketFitScore,
    int PricingVsMarketRateScore,
    int ConstructionQualityScore,
    int FloorFacingScore,
    int ConfigurationScore,
    int AmenitiesFacilitiesScore,
    int LegalStatusPotentialScore,
    int RentalYieldPotentialScore,
    int NeighbourhoodProfileScore,
    int DealSpeedPotentialScore,
    int UniqueSellingPointsScore,
    int CompetitionInAreaScore,
    string? Notes,
    EvaluationRecommendation Recommendation);

public sealed record EvaluationReviewRequest(
    int EvaluationId,
    EvaluationRecommendation Decision,
    string? ReviewNotes);

public sealed record PropertyOfficeVisitRequest(DateTime? ScheduledAt);

public sealed record PropertyListingFeeRequest(decimal ListingFee);

public sealed record PropertyFeePaymentRequest(DateTime PaymentDate);

public sealed record CrystalClearTitleRequest(bool IsCrystalClearTitle);

// ─── Public-facing DTOs ──────────────────────────────────────────

public sealed record PropertyWithPricingDto(
    int? OwnerId,
    int PropertyTypeId,
    int ListingTypeId,
    string? OwnerName,
    string? OwnerMobile,
    string? Type,
    string? Locality,
    decimal? Price,
    decimal? Rent,
    decimal? Deposit,
    decimal? LeaseAmount,
    int? LeaseDuration,
    decimal? SalePrice,
    bool IsNegotiable);

public sealed record PropertyPublicCreateDto(
    int? OwnerId,
    int PropertyTypeId,
    int ListingTypeId,
    string? OwnerName,
    string? OwnerMobile,
    string? Type,
    string? Locality,
    decimal? Price,
    string? Description);

public sealed record PropertyPublicUpdateDto(
    int? OwnerId,
    int? PropertyTypeId,
    int? ListingTypeId,
    string? OwnerName,
    string? OwnerMobile,
    string? Type,
    string? Locality,
    decimal? Price,
    string? Description,
    PropertyStatus? Status,
    bool? IsFeatured,
    DateTime? CreatedAt);

public sealed record PropertySearchRequestDto(
    string? Q,
    string[]? Locations,
    int[]? PropertyTypes,
    int[]? ListingTypes,
    string[]? BhkTypes,
    bool NegotiableOnly,
    decimal? MinPrice,
    decimal? MaxPrice,
    int Page = 1,
    int PageSize = 12);

public sealed record PropertySearchResponseDto
{
    public List<PropertySearchItemDto> Items { get; init; } = new();
    public int Page { get; init; }
    public int PageSize { get; init; }
    public int TotalCount { get; init; }
    public List<string> Locations { get; init; } = new();
    public PriceRangeDto PriceRange { get; init; } = new();
}

public sealed record PriceRangeDto
{
    public decimal Min { get; init; }
    public decimal Max { get; init; }
}

public sealed record PropertySearchItemDto
{
    public int Id { get; init; }
    public int? PropertyTypeId { get; init; }
    public int? ListingTypeId { get; init; }
    public string? Title { get; init; }
    public string? AddressLine2 { get; init; }
    public string? City { get; init; }
    public string? State { get; init; }
    public string? LocationLabel { get; init; }
    public string? Config { get; init; }
    public string? BhkLabel { get; init; }
    public decimal? BuiltUpArea { get; init; }
    public decimal? Area { get; init; }
    public decimal? Rent { get; init; }
    public decimal? LeaseAmount { get; init; }
    public decimal? SalePrice { get; init; }
    public bool IsNegotiable { get; init; }
    public string? Image { get; init; }

    [System.Text.Json.Serialization.JsonIgnore]
    public string? SearchText { get; set; }

    [System.Text.Json.Serialization.JsonIgnore]
    public decimal SortPrice { get; set; }

    [System.Text.Json.Serialization.JsonIgnore]
    public DateTime CreatedAt { get; set; }
}
