using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class HouseFlatDetailsController : Controller
    {
        private readonly IRepository<HouseFlatDetail> _repo;
        public HouseFlatDetailsController(IRepository<HouseFlatDetail> repo) => _repo = repo;

        [HttpGet] public async Task<IActionResult> Get() => Ok(await _repo.GetAllAsync());
        [HttpGet("{id}")] public async Task<IActionResult> Get(int id) => await _repo.GetByIdAsync(id) is HouseFlatDetail h ? Ok(h) : NotFound();
        [HttpPost]
        public async Task<IActionResult> Post([FromBody] HouseFlatDetail houseFlatDetail)
     => CreatedAtAction(nameof(Get),
        new { id = (await _repo.AddAsync(houseFlatDetail)).Property_Id }, houseFlatDetail);

        [HttpPut("{id}")] public async Task<IActionResult> Put(int id, HouseFlatDetail obj) => await _repo.UpdateAsync(id, obj) is HouseFlatDetail h ? Ok(h) : NotFound();
        [HttpDelete("{id}")] public async Task<IActionResult> Delete(int id) => await _repo.DeleteAsync(id) is HouseFlatDetail h ? Ok(h) : NotFound();

        [HttpGet("columns")]
        public IActionResult GetColumns()
        {
            var columns = typeof(HouseFlatDetail)
                .GetProperties()
                .Select(p => p.Name)
                .ToList();

            return Ok(columns);
        }

    }
}
