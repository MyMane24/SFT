namespace MyMane_API.Helpers
{
    public static class PhoneNormalizer
    {
        public static string Normalize(string phone)
        {
            if (string.IsNullOrWhiteSpace(phone))
                return phone;

            // Remove everything except digits
            phone = System.Text.RegularExpressions.Regex.Replace(phone, @"\D", "");

            // If already starts with country code
            if (phone.StartsWith("91") && phone.Length == 12)
                return phone;

            // If local Indian number
            if (phone.Length == 10)
                return "91" + phone;

            return phone;
        }
    }

}
