using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Controllers;

[Route("api/inventory")]
[ApiController]
[Authorize]
public sealed class InventoryController : ControllerBase
{
    private readonly AppDbContext _db;

    public InventoryController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var items = await _db.InventoryUnits.AsNoTracking().ToListAsync();
        return Ok(items);
    }

    [HttpGet("{slNo}")]
    public async Task<IActionResult> GetBySlNo(int slNo)
    {
        var item = await _db.InventoryUnits.AsNoTracking().FirstOrDefaultAsync(u => u.SlNo == slNo);
        if (item == null) return NotFound();
        return Ok(item);
    }

    [HttpPatch("{slNo}/status")]
    public async Task<IActionResult> UpdateStatus(int slNo, [FromBody] UpdateStatusRequest req)
    {
        var item = await _db.InventoryUnits.FirstOrDefaultAsync(u => u.SlNo == slNo);
        if (item == null)
        {
            item = new InventoryUnit
            {
                SlNo = slNo,
                Status = req.Status,
                BuyerName = req.BuyerName,
                BuyerPhone = req.BuyerPhone,
                UpdatedAt = DateTime.UtcNow,
            };
            _db.InventoryUnits.Add(item);
        }
        else
        {
            item.Status = req.Status;
            item.BuyerName = req.BuyerName;
            item.BuyerPhone = req.BuyerPhone;
            item.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
        return Ok(item);
    }
}

public sealed record UpdateStatusRequest(string Status, string? BuyerName, string? BuyerPhone);
