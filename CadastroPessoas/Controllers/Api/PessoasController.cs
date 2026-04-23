using CadastroPessoas.DTOs;
using CadastroPessoas.Services;
using Microsoft.AspNetCore.Mvc;

namespace CadastroPessoas.Controllers.Api;

[ApiController]
[Route("api/[controller]")]
public class PessoasController : ControllerBase
{
    private readonly IPessoaService _service;

    public PessoasController(IPessoaService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Get() =>
        Ok(await _service.ListarAsync());

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var pessoa = await _service.ObterPorIdAsync(id);
        return pessoa is null ? NotFound() : Ok(pessoa);
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] PessoaDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var (sucesso, erro) = await _service.CriarAsync(dto);
        return sucesso ? Ok() : BadRequest(new { erro });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Put(int id, [FromBody] PessoaDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var (sucesso, erro) = await _service.AtualizarAsync(id, dto);
        return sucesso ? Ok() : BadRequest(new { erro });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var (sucesso, erro) = await _service.RemoverAsync(id);
        return sucesso ? Ok() : BadRequest(new { erro });
    }
}
