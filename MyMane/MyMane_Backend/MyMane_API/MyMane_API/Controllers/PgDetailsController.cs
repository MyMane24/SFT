using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PgDetailsController : Controller
    {
        private readonly IRepository<PgDetail> _repo;
        public PgDetailsController(IRepository<PgDetail> repo) => _repo = repo;

        [HttpGet] public async Task<IActionResult> Get() => Ok(await _repo.GetAllAsync());
        [HttpGet("{id}")] public async Task<IActionResult> Get(int id) => await _repo.GetByIdAsync(id) is PgDetail p ? Ok(p) : NotFound();
        [HttpPost] public async Task<IActionResult> Post([FromBody] PgDetail pgDetail) => CreatedAtAction(nameof(Get), new { id = (await _repo.AddAsync(pgDetail)).Property_Id }, pgDetail);
        [HttpPut("{id}")] public async Task<IActionResult> Put(int id, PgDetail obj) => await _repo.UpdateAsync(id, obj) is PgDetail p ? Ok(p) : NotFound();
        [HttpDelete("{id}")] public async Task<IActionResult> Delete(int id) => await _repo.DeleteAsync(id) is PgDetail p ? Ok(p) : NotFound();
        [HttpGet("columns")]
        public IActionResult GetColumns()
        {
            var columns = typeof(PgDetail)
                .GetProperties()
                .Select(p => p.Name)
                .ToList();

            return Ok(columns);
        }
    }
}
