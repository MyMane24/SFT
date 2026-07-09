namespace MyMane.API.Contracts;

public sealed record SiteVisitAssignRequest(
    int LeadId,
    int FieldAssociateId,
    DateTime ScheduledAt,
    string MeetingPoint,
    List<int> PropertyIds,
    string? Remarks);

public sealed record SiteVisitCompleteRequest(string? Remarks, decimal? Latitude, decimal? Longitude);