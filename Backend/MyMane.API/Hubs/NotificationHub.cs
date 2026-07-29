using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace MyMane.API.Hubs;

[Authorize]
public sealed class NotificationHub : Hub
{
    public async Task JoinUserGroup(int userId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"user_{userId}");
    }

    public override async Task OnConnectedAsync()
    {
        var userId = Context.User?.FindFirst("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier")?.Value;
        if (int.TryParse(userId, out var id))
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"user_{id}");
        }
        await base.OnConnectedAsync();
    }
}
