namespace MyMane.API.Services;

public interface IActivityLogger
{
    Task LogAsync(string type, string description, int? userId = null, int? propertyId = null, string? phoneNumber = null);
}
