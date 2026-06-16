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
