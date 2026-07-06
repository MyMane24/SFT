using Microsoft.Extensions.Options;
using MyMane_API.Models.Data;
using MyMane_API.Models.Request;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace MyMane_API.Services
{
    public class WhatsaAppOTPService
    {
        private readonly HttpClient _client;
        private readonly WhatsAppOTPSettings _settings;
        public WhatsaAppOTPService(HttpClient client, IOptions<WhatsAppOTPSettings> settings)
        {
            _client = client;
            _settings = settings.Value;
        }

        // Normalize phone number to digits only
        private string NormalizePhone(string phone)
        {
            if (string.IsNullOrEmpty(phone))
                return phone;
            return System.Text.RegularExpressions.Regex.Replace(phone, @"\D", "");
        }

        private static string NullIfEmpty(string? value) => string.IsNullOrEmpty(value) ? string.Empty : value;

        public async Task<string> SendOtpAsync(string phone, string name)
        {
            var normalizedPhone = NormalizePhone(phone);
            var otp = new Random().Next(100000, 999999).ToString();

            OtpStore.OtpData[normalizedPhone] = otp;

            var payload = new
            {
                messaging_product = "whatsapp",
                to = "91" + normalizedPhone,   // no + sign
                type = "template",
                template = new
                {
                    name = _settings.TemplateName,
                    language = new { code = "en_US" },
                    components = new object[]
                    {
                // BODY
                new
                {
                    type = "body",
                    parameters = new[]
                    {
                        new { type = "text", text = otp }
                    }
                },

                // BUTTON (required because template has it)
                new
                {
                    type = "button",
                    sub_type = "url",
                    index = 0,
                    parameters = new[]
                    {
                        new { type = "text", text = otp }
                    }
                }
                    }
                }
            };

            var request = new HttpRequestMessage(
                HttpMethod.Post,
                $"{_settings.ApiUrl}/{_settings.PhoneNumberId}/messages"
            );

            request.Headers.Authorization =
                new AuthenticationHeaderValue("Bearer", _settings.AccessToken);

            request.Content = new StringContent(
                JsonSerializer.Serialize(payload),
                Encoding.UTF8,
                "application/json"
            );

            var response = await _client.SendAsync(request);

            // IMPORTANT: log error body if 400
            var responseJson = await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode)
            {
                throw new Exception(responseJson);
            }

            using var doc = JsonDocument.Parse(responseJson);

            return doc.RootElement
                      .GetProperty("messages")[0]
                      .GetProperty("id")
                      .GetString() ?? string.Empty;
        }


        public bool VerifyOtp(string phone, string otp)
        {
            // Normalize phone before verification
            var normalizedPhone = NormalizePhone(phone);
            
            if (OtpStore.OtpData.TryGetValue(normalizedPhone, out var storedOtp))
            {
                if (storedOtp == otp)
                {
                    OtpStore.OtpData.Remove(normalizedPhone);
                    return true;
                }
            }

            return false;
        }
    }

}
