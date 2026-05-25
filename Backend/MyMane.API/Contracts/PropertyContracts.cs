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