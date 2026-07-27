using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace MyMane.API.Services.Public
{
    public class WhatsAppApiService
    {
        private readonly HttpClient _httpClient;
        private readonly IConfiguration _config;

        public WhatsAppApiService(HttpClient httpClient, IConfiguration config)
        {
            _httpClient = httpClient;
            _config = config;
        }

        public async Task<string> SendTextMessageAsync(string phoneNumber, string message)
        {
            var token = _config["WhatsApp:AccessToken"];
            var phoneNumberId = _config["WhatsApp:PhoneNumberId"];
            var pluginId = _config["WhatsApp:PluginId"];

            var url = $"https://api.chakrahq.com/v1/ext/plugin/whatsapp/{pluginId}/api/v22.0/{phoneNumberId}/messages";

            var payload = new
            {
                messaging_product = "whatsapp",
                to = phoneNumber,
                type = "text",
                text = new
                {
                    body = message
                }
            };

            var request = new HttpRequestMessage(HttpMethod.Post, url);
            request.Headers.Authorization =
                new AuthenticationHeaderValue("Bearer", token);

            request.Content = new StringContent(
                JsonSerializer.Serialize(payload),
                Encoding.UTF8,
                "application/json"
            );

            var response = await _httpClient.SendAsync(request);
            response.EnsureSuccessStatusCode();

            var json = await response.Content.ReadAsStringAsync();

            using var doc = JsonDocument.Parse(json);

            return doc.RootElement
                      .GetProperty("messages")[0]
                      .GetProperty("id")
                      .GetString();
        }

    }
}
