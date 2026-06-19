namespace MyMane.API.Models;

// ─── CRM-specific enums ──────────────────────────────────────────────

public enum UserRoleName
{
    OpsHead = 1,
    SalesAssociate = 2,
    DocumentationTeam = 3,
    FieldAssociate = 4,
    CRS = 5,
    CoreTeam = 6,
    DocExecutive = 7,
    DocTeamHead = 8,
    Founder = 9
}

public enum LeadStatus
{
    NewLead = 1,
    Contacted = 2,
    Interested = 3,
    SiteVisitScheduled = 4,
    VisitCompleted = 5,
    Negotiation = 6,
    PaymentPending = 7,
    Paid = 8,
    Closed = 9,
    Lost = 10
}

public enum RequirementType
{
    Rental = 1,
    Purchase = 2,
    Commercial = 3
}

public enum PropertyStatus
{
    Draft = 1,
    VerificationPending = 2,
    Verified = 3,
    Published = 4,
    OnHold = 5,
    SoldRented = 6,
    Archived = 7
}

public enum SiteVisitStatus
{
    Scheduled = 1,
    Assigned = 2,
    InProgress = 3,
    Completed = 4,
    Cancelled = 5
}

public enum PaymentStatus
{
    Pending = 1,
    Paid = 2,
    Failed = 3,
    Expired = 4
}

public enum LeadType
{
    Owner = 1,
    Buyer = 2,
    Tenant = 3
}

public enum LeadQuality
{
    Cold = 1,
    Warm = 2,
    Hot = 3
}

public enum EvaluationRecommendation
{
    Proceed = 1,
    OnHold = 2,
    Decline = 3
}

public enum DocumentStatus
{
    Pending = 1,
    Collected = 2,
    Verified = 3,
    Rejected = 4
}

public enum EscalationPriority
{
    Normal = 1,
    High = 2,
    Critical = 3
}

public enum EscalationStatus
{
    Open = 1,
    InProgress = 2,
    Resolved = 3,
    Closed = 4
}

// ─── Legacy/Public-site enums ────────────────────────────────────────

public enum PropertyTypeName
{
    House = 1,
    Flat = 2,
    PG = 3,
    Shop = 4,
    Plot = 5,
    Land = 6,
    Agricultural = 7
}

public enum ListingTypeName
{
    Rent = 1,
    Buy = 2,
    Lease = 3
}

public enum MediaType
{
    Image = 1,
    Video = 2,
    VirtualTour = 3,
    Pdf = 4
}

public enum NotificationType
{
    System = 0,
    Success = 1,
    Alert = 2,
    Info = 3
}

public enum PgCategory
{
    Boys = 1,
    Girls = 2,
    Coliving = 3
}

public enum PreferenceCategory
{
    Tenant = 1,
    Food = 2
}

public enum ProjectType
{
    Layout = 1,
    Apartment = 2
}

public enum PublicPropertyStatus
{
    Pending = 0,
    Approved = 1,
    Rejected = 2,
    Sold = 3
}
