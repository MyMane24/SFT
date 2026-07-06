namespace MyMane_API.Models.Data
{
    public class ExternalAuthSettings
    {
        public string FrontendBaseUrl { get; set; } = string.Empty;
        public GoogleAuthSettings Google { get; set; } = new();
        public FacebookAuthSettings Facebook { get; set; } = new();
    }

    public class GoogleAuthSettings
    {
        public string ClientId { get; set; } = string.Empty;
        public string ClientSecret { get; set; } = string.Empty;
    }

    public class FacebookAuthSettings
    {
        public string ClientId { get; set; } = string.Empty;
        public string ClientSecret { get; set; } = string.Empty;
        public string ApiVersion { get; set; } = "v19.0";
    }
}
