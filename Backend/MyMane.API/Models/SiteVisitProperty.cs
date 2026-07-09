namespace MyMane.API.Models;

public sealed class SiteVisitProperty
{
    public int SiteVisitId { get; set; }
    public SiteVisit SiteVisit { get; set; } = null!;

    public int PropertyId { get; set; }
    public Property Property { get; set; } = null!;
}
