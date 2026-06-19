using System.Text.RegularExpressions;

namespace MyMane.API.Helpers;

public static class PhoneNormalizer
{
    public static string Normalize(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone)) return phone ?? string.Empty;
        phone = Regex.Replace(phone, @"\D", "");
        if (phone.StartsWith("91") && phone.Length == 12) return phone;
        if (phone.Length == 10) return "91" + phone;
        return phone;
    }
}
