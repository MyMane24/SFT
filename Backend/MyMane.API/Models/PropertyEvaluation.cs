using System.ComponentModel.DataAnnotations;

namespace MyMane.API.Models;

public sealed class PropertyEvaluation
{
    public int Id { get; set; }

    public int PropertyId { get; set; }
    public Property? Property { get; set; }

    public int EvaluatedById { get; set; }
    public AppUser? EvaluatedBy { get; set; }

    public int LocationConnectivityScore { get; set; }
    public int LocalityDemandScore { get; set; }
    public int PropertyTypeMarketFitScore { get; set; }
    public int PricingVsMarketRateScore { get; set; }
    public int ConstructionQualityScore { get; set; }
    public int FloorFacingScore { get; set; }
    public int ConfigurationScore { get; set; }
    public int AmenitiesFacilitiesScore { get; set; }
    public int LegalStatusPotentialScore { get; set; }
    public int RentalYieldPotentialScore { get; set; }
    public int NeighbourhoodProfileScore { get; set; }
    public int DealSpeedPotentialScore { get; set; }
    public int UniqueSellingPointsScore { get; set; }
    public int CompetitionInAreaScore { get; set; }

    [MaxLength(4000)]
    public string? Notes { get; set; }

    public EvaluationRecommendation Recommendation { get; set; }

    public int? ReviewedById { get; set; }
    public AppUser? ReviewedBy { get; set; }
    public DateTime? ReviewedAt { get; set; }

    [MaxLength(2000)]
    public string? ReviewNotes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
