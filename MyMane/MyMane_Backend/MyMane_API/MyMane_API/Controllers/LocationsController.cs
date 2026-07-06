using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class LocationsController : Controller
    {
        private readonly IRepository<Locations> _repo;
        public LocationsController(IRepository<Locations> repo) => _repo = repo;

        [HttpGet]
        public async Task<IActionResult> Get() => Ok(await _repo.GetAllAsync());

        [HttpGet("{id}")]
        public async Task<IActionResult> Get(int id) => await _repo.GetByIdAsync(id) is Locations Locations ? Ok(Locations) : NotFound();

        [HttpPost]
        public async Task<IActionResult> Post([FromBody] Locations Locations)
            => CreatedAtAction(nameof(Get),
                new { id = (await _repo.AddAsync(Locations)).Id }, Locations);

        [HttpPut("{id}")]
        public async Task<IActionResult> Put(int id, Locations obj) => await _repo.UpdateAsync(id, obj) is Locations Locations ? Ok(Locations) : NotFound();

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id) => await _repo.DeleteAsync(id) is Locations Locations ? Ok(Locations) : NotFound();

        [HttpGet("columns")]
        public IActionResult GetColumns()
        {
            var columns = typeof(Locations)
                .GetProperties()
                .Select(p => p.Name)
                .ToList();

            return Ok(columns);
        }
    }
}
