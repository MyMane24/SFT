using System.Security.Cryptography;
using System.Text;

namespace MyMane_API.Services
{
    public class WhatsAppSignatureValidator
    {
        private readonly string _appSecret;

        public WhatsAppSignatureValidator(IConfiguration config)
        {
            _appSecret = config["WhatsApp:AppSecret"] ?? string.Empty;
        }

        public bool IsValid(string signatureHeader, string payload)
        {
            if (string.IsNullOrEmpty(signatureHeader))
                return false;

            // Header format: sha256=HASH
            var parts = signatureHeader.Split('=');
            if (parts.Length != 2)
                return false;

            var receivedHash = parts[1];

            using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(_appSecret));
            var hashBytes = hmac.ComputeHash(Encoding.UTF8.GetBytes(payload));
            var computedHash = BitConverter.ToString(hashBytes)
                .Replace("-", "")
                .ToLower();

            return computedHash == receivedHash;
        }
    }
}
