namespace MyMane_API.Helpers
{
    public static class UnixTimeHelper
    {
        public static DateTime FromUnix(string unixTime)
        {
            return DateTimeOffset
                .FromUnixTimeSeconds(long.Parse(unixTime))
                .UtcDateTime;
        }
    }
}
