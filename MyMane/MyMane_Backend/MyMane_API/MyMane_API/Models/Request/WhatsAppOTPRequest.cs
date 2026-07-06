namespace MyMane_API.Models.Request
{
    public class WhatsAppOTPRequest
    {
        public class OtpRequest
        {
            public string Phone { get; set; } = string.Empty;
            public string Name { get; set; } = string.Empty;
        }

        public class VerifyOtpRequest
        {
            public string Phone { get; set; } = string.Empty;
            public string Otp { get; set; } = string.Empty;
        }
    }

    // Top-level classes for model binding
    public class OtpRequestDto
    {
        public string Phone { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
    }

    public class VerifyOtpRequestDto
    {
        public string Phone { get; set; } = string.Empty;
        public string Otp { get; set; } = string.Empty;
        public string Flow { get; set; } = string.Empty;
    }

}
