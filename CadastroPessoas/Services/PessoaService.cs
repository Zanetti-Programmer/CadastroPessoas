using CadastroPessoas.Data;
using CadastroPessoas.DTOs;
using CadastroPessoas.Models;
using Microsoft.EntityFrameworkCore;

namespace CadastroPessoas.Services;

public class PessoaService : IPessoaService
{
    private readonly AppDbContext _context;

    public PessoaService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<PessoaDto>> ListarAsync()
    {
        return await _context.Pessoas
            .OrderBy(p => p.Nome)
            .Select(p => PessoaDto.FromEntity(p))
            .ToListAsync();
    }

    public async Task<PessoaDto?> ObterPorIdAsync(int id)
    {
        var pessoa = await _context.Pessoas.FindAsync(id);
        return pessoa is null ? null : PessoaDto.FromEntity(pessoa);
    }

    public async Task<(bool Sucesso, string? Erro)> CriarAsync(PessoaDto dto)
    {
        var erro = await ValidarAsync(dto);
        if (erro is not null) return (false, erro);

        var pessoa = dto.ToEntity();
        pessoa.CriadoEm = DateTime.UtcNow;

        _context.Pessoas.Add(pessoa);
        await _context.SaveChangesAsync();
        return (true, null);
    }

    public async Task<(bool Sucesso, string? Erro)> AtualizarAsync(int id, PessoaDto dto)
    {
        var pessoa = await _context.Pessoas.FindAsync(id);
        if (pessoa is null) return (false, "Pessoa não encontrada.");

        var erro = await ValidarAsync(dto, idExcluir: id);
        if (erro is not null) return (false, erro);

        pessoa.Nome = dto.Nome;
        pessoa.Email = dto.Email;
        pessoa.DataNascimento = dto.DataNascimento;
        pessoa.Telefone = dto.Telefone;
        pessoa.Observacoes = dto.Observacoes;
        pessoa.AtualizadoEm = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return (true, null);
    }

    public async Task<(bool Sucesso, string? Erro)> RemoverAsync(int id)
    {
        var pessoa = await _context.Pessoas.FindAsync(id);
        if (pessoa is null) return (false, "Pessoa não encontrada.");

        _context.Pessoas.Remove(pessoa);
        await _context.SaveChangesAsync();
        return (true, null);
    }

    private async Task<string?> ValidarAsync(PessoaDto dto, int? idExcluir = null)
    {
        if (CalcularIdade(dto.DataNascimento) < 18)
            return "A pessoa deve ter pelo menos 18 anos.";

        var emailExiste = await _context.Pessoas
            .AnyAsync(p => p.Email == dto.Email && p.Id != (idExcluir ?? 0));

        if (emailExiste)
            return "Este e-mail já está cadastrado.";

        return null;
    }

    private static int CalcularIdade(DateTime dataNascimento)
    {
        var hoje = DateTime.Today;
        var idade = hoje.Year - dataNascimento.Year;
        if (dataNascimento.Date > hoje.AddYears(-idade)) idade--;
        return idade;
    }
}
