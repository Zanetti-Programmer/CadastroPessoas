using CadastroPessoas.Common;
using CadastroPessoas.Data;
using CadastroPessoas.DTOs;
using CadastroPessoas.Validators;
using Microsoft.EntityFrameworkCore;

namespace CadastroPessoas.Services;

public class PessoaService(AppDbContext context, ILogger<PessoaService> logger) : IPessoaService
{
    public async Task<IEnumerable<PessoaDto>> ListarAsync(CancellationToken ct = default)
    {
        return await context.Pessoas
            .OrderBy(p => p.Nome)
            .Select(p => PessoaDto.FromEntity(p))
            .ToListAsync(ct);
    }

    public async Task<PessoaDto?> ObterPorIdAsync(int id, CancellationToken ct = default)
    {
        var pessoa = await context.Pessoas.FindAsync([id], ct);
        return pessoa is null ? null : PessoaDto.FromEntity(pessoa);
    }

    public async Task<Result> CriarAsync(PessoaDto dto, CancellationToken ct = default)
    {
        var validacao = await ValidarAsync(dto, ct: ct);
        if (!validacao.Sucesso) return validacao;

        var pessoa = dto.ToEntity();
        context.Pessoas.Add(pessoa);
        await context.SaveChangesAsync(ct);
        logger.LogInformation("Pessoa criada: {Email}", dto.Email);
        return Result.Ok(pessoa.Id);
    }

    public async Task<Result> AtualizarAsync(int id, PessoaDto dto, CancellationToken ct = default)
    {
        var pessoa = await context.Pessoas.FindAsync([id], ct);
        if (pessoa is null) return Result.Fail("Pessoa não encontrada.");

        var validacao = await ValidarAsync(dto, idExcluir: id, ct: ct);
        if (!validacao.Sucesso) return validacao;

        pessoa.Nome          = dto.Nome;
        pessoa.Email         = dto.Email;
        pessoa.DataNascimento = dto.DataNascimento;
        pessoa.Cpf           = string.IsNullOrWhiteSpace(dto.Cpf) ? null : dto.Cpf;
        pessoa.Telefone      = dto.Telefone;
        pessoa.Cep           = dto.Cep;
        pessoa.Logradouro    = dto.Logradouro;
        pessoa.Numero        = dto.Numero;
        pessoa.Complemento   = dto.Complemento;
        pessoa.Bairro        = dto.Bairro;
        pessoa.Cidade        = dto.Cidade;
        pessoa.Uf            = dto.Uf;
        pessoa.Observacoes   = dto.Observacoes;

        await context.SaveChangesAsync(ct);
        logger.LogInformation("Pessoa atualizada: id={Id}", id);
        return Result.Ok();
    }

    public async Task<Result> RemoverAsync(int id, CancellationToken ct = default)
    {
        var pessoa = await context.Pessoas.FindAsync([id], ct);
        if (pessoa is null) return Result.Fail("Pessoa não encontrada.");

        pessoa.ExcluidoEm = DateTime.UtcNow;
        await context.SaveChangesAsync(ct);
        logger.LogInformation("Pessoa removida (soft delete): id={Id}", id);
        return Result.Ok();
    }

    public async Task<Result> RestaurarAsync(int id, CancellationToken ct = default)
    {
        var pessoa = await context.Pessoas
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        if (pessoa is null) return Result.Fail("Pessoa não encontrada.");
        if (pessoa.ExcluidoEm is null) return Result.Fail("Pessoa não está excluída.");

        pessoa.ExcluidoEm = null;
        await context.SaveChangesAsync(ct);
        logger.LogInformation("Pessoa restaurada: id={Id}", id);
        return Result.Ok();
    }

    private async Task<Result> ValidarAsync(PessoaDto dto, int? idExcluir = null, CancellationToken ct = default)
    {
        var validator = new PessoaValidator();
        var resultado = await validator.ValidateAsync(dto, ct);
        if (!resultado.IsValid)
            return Result.Fail(resultado.Errors[0].ErrorMessage);

        if (await context.Pessoas.AnyAsync(p => p.Email == dto.Email && p.Id != (idExcluir ?? 0), ct))
            return Result.Fail("Este e-mail já está cadastrado.");

        if (!string.IsNullOrWhiteSpace(dto.Cpf) &&
            await context.Pessoas.AnyAsync(p => p.Cpf == dto.Cpf && p.Id != (idExcluir ?? 0), ct))
            return Result.Fail("Este CPF já está cadastrado.");

        return Result.Ok();
    }
}
