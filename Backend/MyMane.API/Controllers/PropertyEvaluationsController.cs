using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Contracts;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Services;
using System.IdentityModel.Tokens.Jwt;

namespace MyMane.API.Controllers;

[ApiController]
[Authorize]
[Route("api/property-evaluations")]
public sealed class PropertyEvaluationsController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly ActivityLogService activityLog;

    public PropertyEvaluationsController(AppDbContext dbContext, ActivityLogService activityLog)
    {
        this.dbContext = dbContext;
        this.activityLog = activityLog;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<PropertyEvaluation>>> GetAll(
        [FromQuery] int? propertyId,
        [FromQuery] string? recommendation,
        [FromQuery] bool? reviewed,
        CancellationToken ct)
    {
        var query = dbContext.PropertyEvaluations
            .Include(e => e.Property)
            .Include(e => e.EvaluatedBy)
            .Include(e => e.ReviewedBy)
            .AsNoTracking();

        if (propertyId.HasValue)
            query = query.Where(e => e.PropertyId == propertyId.Value);

        if (!string.IsNullOrWhiteSpace(recommendation) && Enum.TryParse<EvaluationRecommendation>(recommendation, true, out var rec))
            query = query.Where(e => e.Recommendation == rec);

        if (reviewed == true)
            query = query.Where(e => e.ReviewedById != null);
        else if (reviewed == false)
            query = query.Where(e => e.ReviewedById == null);

        var evaluations = await query.OrderByDescending(e => e.CreatedAt).ToListAsync(ct);
        return Ok(evaluations);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PropertyEvaluation>> GetById(int id, CancellationToken ct)
    {
        var evaluation = await dbContext.PropertyEvaluations
            .Include(e => e.Property)
            .Include(e => e.EvaluatedBy)
            .Include(e => e.ReviewedBy)
            .AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == id, ct);

        return evaluation is null ? NotFound() : Ok(evaluation);
    }

    [HttpPost]
    [Authorize(Roles = "CoreTeam, OpsHead")]
    public async Task<ActionResult<PropertyEvaluation>> Create(PropertyEvaluationRequest request, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == request.PropertyId, ct);
        if (property is null)
            return BadRequest(new { message = "Property not found" });

        var evaluation = new PropertyEvaluation
        {
            PropertyId = request.PropertyId,
            EvaluatedById = GetCurrentUserId(),
            LocationConnectivityScore = request.LocationConnectivityScore,
            LocalityDemandScore = request.LocalityDemandScore,
            PropertyTypeMarketFitScore = request.PropertyTypeMarketFitScore,
            PricingVsMarketRateScore = request.PricingVsMarketRateScore,
            ConstructionQualityScore = request.ConstructionQualityScore,
            FloorFacingScore = request.FloorFacingScore,
            ConfigurationScore = request.ConfigurationScore,
            AmenitiesFacilitiesScore = request.AmenitiesFacilitiesScore,
            LegalStatusPotentialScore = request.LegalStatusPotentialScore,
            RentalYieldPotentialScore = request.RentalYieldPotentialScore,
            NeighbourhoodProfileScore = request.NeighbourhoodProfileScore,
            DealSpeedPotentialScore = request.DealSpeedPotentialScore,
            UniqueSellingPointsScore = request.UniqueSellingPointsScore,
            CompetitionInAreaScore = request.CompetitionInAreaScore,
            Notes = request.Notes,
            Recommendation = request.Recommendation
        };

        dbContext.PropertyEvaluations.Add(evaluation);
        await dbContext.SaveChangesAsync(ct);

        await activityLog.LogAsync(GetCurrentUserId(), $"Created evaluation for property #{request.PropertyId} with recommendation {request.Recommendation}", "PropertyEvaluation", evaluation.Id.ToString(), ct);

        return CreatedAtAction(nameof(GetById), new { id = evaluation.Id }, evaluation);
    }

    [HttpPatch("{id:int}/review")]
    [Authorize(Roles = "OpsHead")]
    public async Task<IActionResult> Review(int id, EvaluationReviewRequest request, CancellationToken ct)
    {
        var evaluation = await dbContext.PropertyEvaluations
            .Include(e => e.Property)
            .FirstOrDefaultAsync(e => e.Id == id, ct);

        if (evaluation is null) return NotFound();

        evaluation.Recommendation = request.Decision;
            evaluation.ReviewedById = GetCurrentUserId();
            evaluation.ReviewedAt = DateTime.UtcNow;
            evaluation.ReviewNotes = request.ReviewNotes;

            var property = evaluation.Property;
            if (property is not null)
            {
                switch (request.Decision)
                {
                    case EvaluationRecommendation.Proceed:
                        property.Status = PropertyStatus.VerificationPending;
                        break;
                    case EvaluationRecommendation.OnHold:
                        property.Status = PropertyStatus.OnHold;
                        break;
                    case EvaluationRecommendation.Decline:
                        property.Status = PropertyStatus.Archived;
                        break;
                }
                property.UpdatedAt = DateTime.UtcNow;
            }

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Reviewed evaluation {id} with decision {request.Decision}", "PropertyEvaluation", id.ToString(), ct);

        return NoContent();
    }

    private int GetCurrentUserId() =>
        int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var uid) ? uid : 0;
}
