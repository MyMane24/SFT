using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AmenitiesController : Controller
    {
        private readonly IRepository<Amenity> _repo;
        public AmenitiesController(IRepository<Amenity> repo) => _repo = repo;

        [HttpGet] public async Task<IActionResult> Get() => Ok(await _repo.GetAllAsync());
        [HttpGet("{id}")] public async Task<IActionResult> Get(int id) => await _repo.GetByIdAsync(id) is Amenity a ? Ok(a) : NotFound();
        [HttpPost] public async Task<IActionResult> Post(Amenity obj) => CreatedAtAction(nameof(Get), new { id = (await _repo.AddAsync(obj)).Id }, obj);
        [HttpPut("{id}")] public async Task<IActionResult> Put(int id, Amenity obj) => await _repo.UpdateAsync(id, obj) is Amenity a ? Ok(a) : NotFound();
        [HttpDelete("{id}")] public async Task<IActionResult> Delete(int id) => await _repo.DeleteAsync(id) is Amenity a ? Ok(a) : NotFound();
    }
}
