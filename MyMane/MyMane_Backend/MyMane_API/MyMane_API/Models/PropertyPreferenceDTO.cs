namespace MyMane_API.Models
{
    public class PropertyPreferenceDTO
    {
        public int Property_Id { get; set; }
        public int PreferenceId { get; set; }
        public string? PreferenceName { get; set; }
        public PreferenceCategory Category { get; set; }
    }

}
