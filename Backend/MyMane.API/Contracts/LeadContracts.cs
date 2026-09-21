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
    string? WizardData,
    bool IsImported = false);

public sealed record LeadStatusRequest(LeadStatus Status, int? InventorySlNo = null);
public sealed record LeadAssignRequest(int? AssignedToUserId);
public sealed record LeadFollowUpRequest(DateTime? FollowUpDate);
public sealed record CompleteFollowUpRequest(FollowUpOutcome Outcome, string? Notes, DateTime? NextScheduledFor);
public sealed record LeadNotesRequest(string Notes);
public sealed record UpdateWizardDataRequest(string WizardData);
public sealed record LeadSearchRequest(string? Search, string? Status, string? SourceChannel, int? AssignedToUserId, DateTime? FollowUpFrom, DateTime? FollowUpTo, LeadType? LeadType, LeadQuality? Quality);

// ── Bulk Import DTOs ──

public sealed class LeadImportRow
{
    public string Name { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? City { get; set; }
    public string? Quality { get; set; }
    public string? SourceChannel { get; set; }
    public string? Notes { get; set; }
    // Step 2 CRS wizard fields
    public string? PropertyCategory { get; set; }
    public string? BhkConfiguration { get; set; }
    public string? FloorPreference { get; set; }
    public string? FacingPreference { get; set; }
    public string? RequiredTower { get; set; }
    public string? ParkingRequired { get; set; }
    public string? OccupationType { get; set; }
    public string? ExpectedMoveInDate { get; set; }
    public string? Remarks { get; set; }
}

public sealed class LeadImportPreviewRow
{
    public int RowIndex { get; set; }
    public LeadImportRow Data { get; set; } = new();
    public string Status { get; set; } = "valid"; // "valid" | "duplicate" | "error"
    public int? ExistingLeadId { get; set; }
    public string? ExistingLeadName { get; set; }
    public string? ErrorMessage { get; set; }
}

public sealed class LeadImportPreviewResponse
{
    public int TotalRows { get; set; }
    public int ValidRows { get; set; }
    public int DuplicateRows { get; set; }
    public int ErrorRows { get; set; }
    public List<LeadImportPreviewRow> Rows { get; set; } = new();
}

public sealed class LeadImportDecision
{
    public int RowIndex { get; set; }
    public string Action { get; set; } = "import"; // "import" | "skip" | "update"
}

public sealed class LeadImportConfirmRequest
{
    public List<LeadImportDecision> Decisions { get; set; } = new();
}

public sealed class LeadImportConfirmResponse
{
    public int Created { get; set; }
    public int Skipped { get; set; }
    public int Errors { get; set; }
    public List<string> ErrorMessages { get; set; } = new();
}

public sealed record LeadQualifyRequest(
    string? Email,
    string? City,
    decimal? Budget,
    string? ApartmentType,
    RequirementType RequirementType,
    LeadType LeadType,
    LeadQuality? Quality,
    string? SourceChannel,
    string? Notes,
    string? WizardData);

public sealed class LeadImportFullDecision
{
    public int RowIndex { get; set; }
    public string Action { get; set; } = "import";
    public LeadImportRow Data { get; set; } = new();
    public int? ExistingLeadId { get; set; }
}

public sealed class LeadImportFullRequest
{
    public List<LeadImportFullDecision> Decisions { get; set; } = new();
}

public sealed class BulkDeleteRequest
{
    public List<int> Ids { get; set; } = new();
}
