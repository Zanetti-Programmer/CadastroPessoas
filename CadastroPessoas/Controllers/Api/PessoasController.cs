using CadastroPessoas.DTOs;
using CadastroPessoas.Services;
using Microsoft.AspNetCore.Mvc;

namespace CadastroPessoas.Controllers.Api;

[ApiController]
[Route("api/[controller]")]
public class PessoasController(IPessoaService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get(CancellationToken ct) =>
        Ok(await service.ListarAsync(ct));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id, CancellationToken ct)
    {
        var pessoa = await service.ObterPorIdAsync(id, ct);
        return pessoa is null ? NotFound() : Ok(pessoa);
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] PessoaDto dto, CancellationToken ct)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        var result = await service.CriarAsync(dto, ct);
        return result.Sucesso ? Ok(new { id = result.Id }) : BadRequest(new { erro = result.Erro });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Put(int id, [FromBody] PessoaDto dto, CancellationToken ct)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        var result = await service.AtualizarAsync(id, dto, ct);
        return result.Sucesso ? Ok() : BadRequest(new { erro = result.Erro });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var result = await service.RemoverAsync(id, ct);
        return result.Sucesso ? Ok() : BadRequest(new { erro = result.Erro });
    }

    [HttpPost("{id:int}/restaurar")]
    public async Task<IActionResult> Restaurar(int id, CancellationToken ct)
    {
        var result = await service.RestaurarAsync(id, ct);
        return result.Sucesso ? Ok() : BadRequest(new { erro = result.Erro });
    }
}
