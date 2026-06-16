using MyMane.API.Models;

namespace MyMane.API.Contracts;

public sealed record EscalationRequest(
    string Title,
    string? Description,
    string? EntityType,
    string? EntityId,
    EscalationPriority Priority);

public sealed record EscalationAssignRequest(int? AssignedToId);

public sealed record EscalationResolveRequest(string? Resolution);
