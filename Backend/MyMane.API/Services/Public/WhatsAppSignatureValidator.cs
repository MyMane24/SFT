using Microsoft.Extensions.Configuration;
using System.Security.Cryptography;
using System.Text;

namespace MyMane.API.Services.Public
{
    public class WhatsAppSignatureValidator
    {
        private readonly string _appSecret;

        public WhatsAppSignatureValidator(IConfiguration config)
        {
            _appSecret = config["WhatsApp:AppSecret"];
        }

        public bool IsValid(string signatureHeader, string payload)
        {
            if (string.IsNullOrEmpty(signatureHeader))
                return false;

            var parts = signatureHeader.Split('=');
            if (parts.Length != 2)
                return false;

            var receivedHash = parts[1];

            using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(_appSecret));
            var computedHashBytes = hmac.ComputeHash(Encoding.UTF8.GetBytes(payload));
            var receivedHashBytes = Convert.FromHexString(receivedHash);

            return CryptographicOperations.FixedTimeEquals(computedHashBytes, receivedHashBytes);
        }
    }
}
