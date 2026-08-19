using MyMane.API.Models;

namespace MyMane.API.Contracts;

public sealed record LeadRequest(
    string Name,
    string MobileNumber,
    string? Email,
    string? City,
    decimal? Budget,
    RequirementType RequirementType,
    LeadType LeadType,
    LeadQuality? Quality,
    string? SourceChannel,
    string? CampaignId,
    string? AdSource,
    string? UtmData,
    string? Notes,
    string? WizardData);

public sealed record LeadStatusRequest(LeadStatus Status);
public sealed record LeadAssignRequest(int? AssignedToUserId);
public sealed record LeadFollowUpRequest(DateTime? FollowUpDate);
public sealed record CompleteFollowUpRequest(FollowUpOutcome Outcome, string? Notes, DateTime? NextScheduledFor);
public sealed record LeadNotesRequest(string Notes);
public sealed record LeadSearchRequest(string? Search, string? Status, string? SourceChannel, int? AssignedToUserId, DateTime? FollowUpFrom, DateTime? FollowUpTo, LeadType? LeadType, LeadQuality? Quality);
