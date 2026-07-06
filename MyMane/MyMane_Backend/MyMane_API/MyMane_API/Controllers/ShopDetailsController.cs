using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ShopDetailsController : Controller
    {
        private readonly IRepository<ShopDetail> _repo;
        public ShopDetailsController(IRepository<ShopDetail> repo) => _repo = repo;

        [HttpGet] public async Task<IActionResult> Get() => Ok(await _repo.GetAllAsync());
        [HttpGet("{id}")] public async Task<IActionResult> Get(int id) => await _repo.GetByIdAsync(id) is ShopDetail s ? Ok(s) : NotFound();
        [HttpPost] public async Task<IActionResult> Post([FromBody] ShopDetail shoptDetail) => CreatedAtAction(nameof(Get), new { id = (await _repo.AddAsync(shoptDetail)).Property_Id }, shoptDetail);
        [HttpPut("{id}")] public async Task<IActionResult> Put(int id, ShopDetail obj) => await _repo.UpdateAsync(id, obj) is ShopDetail s ? Ok(s) : NotFound();
        [HttpDelete("{id}")] public async Task<IActionResult> Delete(int id) => await _repo.DeleteAsync(id) is ShopDetail s ? Ok(s) : NotFound();

        [HttpGet("columns")]
        public IActionResult GetColumns()
        {
            var columns = typeof(ShopDetail)
                .GetProperties()
                .Select(p => p.Name)
                .ToList();

            return Ok(columns);
        }
    }
}
