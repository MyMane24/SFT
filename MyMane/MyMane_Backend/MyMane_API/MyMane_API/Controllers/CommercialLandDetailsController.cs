using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CommercialLandDetailsController : Controller
    {
        private readonly IRepository<CommercialLandDetail> _repo;
        public CommercialLandDetailsController(IRepository<CommercialLandDetail> repo) => _repo = repo;

        [HttpGet] public async Task<IActionResult> Get() => Ok(await _repo.GetAllAsync());
        [HttpGet("{id}")] public async Task<IActionResult> Get(int id) => await _repo.GetByIdAsync(id) is CommercialLandDetail c ? Ok(c) : NotFound();
        [HttpPost] public async Task<IActionResult> Post([FromBody] CommercialLandDetail comtDetail) => CreatedAtAction(nameof(Get), new { id = (await _repo.AddAsync(comtDetail)).Property_Id }, comtDetail);
        [HttpPut("{id}")] public async Task<IActionResult> Put(int id, CommercialLandDetail obj) => await _repo.UpdateAsync(id, obj) is CommercialLandDetail c ? Ok(c) : NotFound();
        [HttpDelete("{id}")] public async Task<IActionResult> Delete(int id) => await _repo.DeleteAsync(id) is CommercialLandDetail c ? Ok(c) : NotFound();
        [HttpGet("columns")]
        public IActionResult GetColumns()
        {
            var columns = typeof(CommercialLandDetail)
                .GetProperties()
                .Select(p => p.Name)
                .ToList();

            return Ok(columns);
        }
    }
}
