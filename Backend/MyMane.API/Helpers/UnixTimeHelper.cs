namespace MyMane.API.Helpers;

public static class UnixTimeHelper
{
    public static DateTime FromUnix(string? timestamp)
    {
        if (long.TryParse(timestamp, out var unix))
            return DateTimeOffset.FromUnixTimeSeconds(unix).UtcDateTime;
        return DateTime.UtcNow;
    }
}
