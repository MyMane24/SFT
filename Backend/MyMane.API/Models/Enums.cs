namespace MyMane.API.Models;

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
