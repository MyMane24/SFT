using MyMane.API.Models;

namespace MyMane.API.Contracts;

public sealed record SiteVisitRequest(int? PropertyId, int? LeadId, int? FieldAssociateId, DateTime ScheduledAt, string? Remarks, decimal? Latitude, decimal? Longitude);
public sealed record SiteVisitCompleteRequest(string? Remarks, decimal? Latitude, decimal? Longitude);
public sealed record SiteVisitStatusRequest(SiteVisitStatus Status, string? Remarks);