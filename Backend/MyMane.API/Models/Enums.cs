namespace MyMane.API.Models;

public enum UserRoleName
{
    OpsHead = 1,
    SalesAssociate = 2,
    DocumentationTeam = 3,
    FieldAssociate = 4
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