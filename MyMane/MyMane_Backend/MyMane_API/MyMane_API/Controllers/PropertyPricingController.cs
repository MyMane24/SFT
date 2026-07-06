using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PropertyPricingController : Controller
    {
        private readonly IRepository<PropertyPricing> _repo;
        public PropertyPricingController(IRepository<PropertyPricing> repo) => _repo = repo;

        [HttpGet] public async Task<IActionResult> Get() => Ok(await _repo.GetAllAsync());
        [HttpGet("{id}")] public async Task<IActionResult> Get(int id) => await _repo.GetByIdAsync(id) is PropertyPricing p ? Ok(p) : NotFound();
        [HttpPost] public async Task<IActionResult> Post(PropertyPricing obj) => CreatedAtAction(nameof(Get), new { id = (await _repo.AddAsync(obj)).Property_Id }, obj);
        [HttpPut("{id}")]
        public async Task<IActionResult> Put(int id, [FromBody] PropertyPricingUpdateDto dto)
        {
            if (dto == null) return BadRequest("Invalid request");

            var existing = await _repo.GetByIdAsync(id);
            if (existing == null) return NotFound();

            if (dto.Property_Id.HasValue) existing.Property_Id = dto.Property_Id.Value;
            if (dto.Rent.HasValue) existing.Rent = dto.Rent.Value;
            if (dto.Deposit.HasValue) existing.Deposit = dto.Deposit.Value;
            if (dto.Lease_Amount.HasValue) existing.Lease_Amount = dto.Lease_Amount.Value;
            if (dto.Lease_Duration.HasValue) existing.Lease_Duration = dto.Lease_Duration.Value;
            if (dto.Sale_Price.HasValue) existing.Sale_Price = dto.Sale_Price.Value;
            if (dto.is_negotiable.HasValue) existing.is_negotiable = dto.is_negotiable.Value;

            await _repo.UpdateAsync(existing);
            return Ok(existing);
        }
        [HttpDelete("{id}")] public async Task<IActionResult> Delete(int id) => await _repo.DeleteAsync(id) is PropertyPricing p ? Ok(p) : NotFound();
        // PropertyPricingController.cs
        [HttpGet("range")]
        public async Task<IActionResult> GetPriceRange()
        {
            var result = await _repo.GetPriceRange();
            return Ok(result);
        }
    }

}
