using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models.Request
{
    public class SocialAuthRequest
    {
        [Required]
        public string Token { get; set; } = string.Empty;
    }

    public class CompleteSocialSignupRequest
    {
        [Required]
        public string SignupToken { get; set; } = string.Empty;

        [Required]
        public string Phone { get; set; } = string.Empty;

        [Required]
        public string Otp { get; set; } = string.Empty;
    }
}
