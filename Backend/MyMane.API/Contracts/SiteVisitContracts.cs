namespace MyMane.API.Contracts;

public sealed record SiteVisitAssignRequest(
    int LeadId,
    int FieldAssociateId,
    DateTime ScheduledAt,
    string MeetingPoint,
    List<int>? PropertyIds,
    string? Remarks,
    int DurationMinutes = 60);

public sealed record SiteVisitCompleteRequest(string? Remarks, decimal? Latitude, decimal? Longitude);

public sealed record SiteVisitRescheduleRequest(
    DateTime NewScheduledAt,
    int? NewDurationMinutes,
    string? Reason);

public sealed record SiteVisitCancelRequest(
    string? CancellationReason);

public sealed record SiteVisitFeedbackRequest(
    string? Reaction,
    string? Feedback,
    int? Rating);

public sealed record SiteVisitAvailabilityRequest(
    int FieldAssociateId,
    DateTime Date);