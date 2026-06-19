using Google.Apis.Auth;
using MyMane.API.Models;
using System.Net.Http.Json;
using System.Text.Json.Serialization;

namespace MyMane.API.Services.Public
{
    public class ExternalAuthService
    {
        private readonly HttpClient _httpClient;
        private readonly ExternalAuthSettings _settings;

        public ExternalAuthService(HttpClient httpClient, IConfiguration configuration)
        {
            _httpClient = httpClient;
            _settings = configuration.GetSection("ExternalAuth").Get<ExternalAuthSettings>() ?? new ExternalAuthSettings();
        }

        public async Task<ExternalUserProfile> VerifyGoogleTokenAsync(string idToken)
        {
            if (string.IsNullOrWhiteSpace(_settings.Google.ClientId))
            {
                throw new InvalidOperationException("Google auth is not configured.");
            }

            var payload = await GoogleJsonWebSignature.ValidateAsync(idToken, new GoogleJsonWebSignature.ValidationSettings
            {
                Audience = new[] { _settings.Google.ClientId }
            });

            return new ExternalUserProfile
            {
                Provider = "google",
                ProviderUserId = payload.Subject,
                Email = payload.Email,
                Firstname = payload.GivenName ?? GetFirstName(payload.Name),
                Lastname = payload.FamilyName ?? GetLastName(payload.Name),
                FullName = payload.Name
            };
        }

        public async Task<ExternalUserProfile> VerifyFacebookTokenAsync(string userAccessToken)
        {
            if (string.IsNullOrWhiteSpace(_settings.Facebook.ClientId) ||
                string.IsNullOrWhiteSpace(_settings.Facebook.ClientSecret))
            {
                throw new InvalidOperationException("Facebook auth is not configured.");
            }

            var apiVersion = string.IsNullOrWhiteSpace(_settings.Facebook.ApiVersion)
                ? "v19.0"
                : _settings.Facebook.ApiVersion;

            var appAccessToken = $"{_settings.Facebook.ClientId}|{_settings.Facebook.ClientSecret}";
            var debugUrl = $"https://graph.facebook.com/{apiVersion}/debug_token?input_token={Uri.EscapeDataString(userAccessToken)}&access_token={Uri.EscapeDataString(appAccessToken)}";
            var debugResponse = await _httpClient.GetFromJsonAsync<FacebookDebugTokenResponse>(debugUrl)
                ?? throw new InvalidOperationException("Facebook token validation failed.");

            if (debugResponse.Data == null || !debugResponse.Data.IsValid)
            {
                throw new InvalidOperationException("Facebook token is invalid.");
            }

            if (!string.Equals(debugResponse.Data.AppId, _settings.Facebook.ClientId, StringComparison.Ordinal))
            {
                throw new InvalidOperationException("Facebook token does not belong to this app.");
            }

            var profileUrl = $"https://graph.facebook.com/{apiVersion}/me?fields=id,name,first_name,last_name,email&access_token={Uri.EscapeDataString(userAccessToken)}";
            var profile = await _httpClient.GetFromJsonAsync<FacebookProfileResponse>(profileUrl)
                ?? throw new InvalidOperationException("Facebook profile lookup failed.");

            if (string.IsNullOrWhiteSpace(profile.Id))
            {
                throw new InvalidOperationException("Facebook profile is missing an id.");
            }

            return new ExternalUserProfile
            {
                Provider = "facebook",
                ProviderUserId = profile.Id,
                Email = profile.Email,
                Firstname = profile.FirstName ?? GetFirstName(profile.Name),
                Lastname = profile.LastName ?? GetLastName(profile.Name),
                FullName = profile.Name
            };
        }

        private static string GetFirstName(string? fullName)
        {
            if (string.IsNullOrWhiteSpace(fullName)) return "Social";
            return fullName.Split(' ', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault() ?? "Social";
        }

        private static string GetLastName(string? fullName)
        {
            if (string.IsNullOrWhiteSpace(fullName)) return "User";

            var parts = fullName.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length <= 1) return "User";
            return string.Join(' ', parts.Skip(1));
        }

        private class FacebookDebugTokenResponse
        {
            [JsonPropertyName("data")]
            public FacebookDebugTokenData? Data { get; set; }
        }

        private class FacebookDebugTokenData
        {
            [JsonPropertyName("app_id")]
            public string? AppId { get; set; }

            [JsonPropertyName("is_valid")]
            public bool IsValid { get; set; }
        }

        private class FacebookProfileResponse
        {
            [JsonPropertyName("id")]
            public string Id { get; set; } = string.Empty;

            [JsonPropertyName("name")]
            public string? Name { get; set; }

            [JsonPropertyName("first_name")]
            public string? FirstName { get; set; }

            [JsonPropertyName("last_name")]
            public string? LastName { get; set; }

            [JsonPropertyName("email")]
            public string? Email { get; set; }
        }
    }

    public class ExternalUserProfile
    {
        public string Provider { get; set; } = string.Empty;
        public string ProviderUserId { get; set; } = string.Empty;
        public string? Email { get; set; }
        public string Firstname { get; set; } = "Social";
        public string Lastname { get; set; } = "User";
        public string? FullName { get; set; }
    }
}
