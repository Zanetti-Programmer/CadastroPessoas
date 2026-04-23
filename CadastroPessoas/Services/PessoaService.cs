using CadastroPessoas.Data;
using CadastroPessoas.DTOs;
using CadastroPessoas.Models;
using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;

namespace CadastroPessoas.Services;

public class PessoaService : IPessoaService
{
    private readonly AppDbContext _context;

    public PessoaService(AppDbContext context) => _context = context;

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
        pessoa.Cpf = string.IsNullOrWhiteSpace(dto.Cpf) ? null : dto.Cpf;
        pessoa.Telefone = dto.Telefone;
        pessoa.Cep = dto.Cep;
        pessoa.Logradouro = dto.Logradouro;
        pessoa.Numero = dto.Numero;
        pessoa.Complemento = dto.Complemento;
        pessoa.Bairro = dto.Bairro;
        pessoa.Cidade = dto.Cidade;
        pessoa.Uf = dto.Uf;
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

        if (await _context.Pessoas.AnyAsync(p => p.Email == dto.Email && p.Id != (idExcluir ?? 0)))
            return "Este e-mail já está cadastrado.";

        if (!string.IsNullOrWhiteSpace(dto.Cpf))
        {
            var cpfNumeros = Regex.Replace(dto.Cpf, @"\D", "");
            if (!ValidarCpf(cpfNumeros))
                return "CPF inválido.";

            if (await _context.Pessoas.AnyAsync(p => p.Cpf == dto.Cpf && p.Id != (idExcluir ?? 0)))
                return "Este CPF já está cadastrado.";
        }

        return null;
    }

    private static int CalcularIdade(DateTime dataNascimento)
    {
        var hoje = DateTime.Today;
        var idade = hoje.Year - dataNascimento.Year;
        if (dataNascimento.Date > hoje.AddYears(-idade)) idade--;
        return idade;
    }

    private static bool ValidarCpf(string cpf)
    {
        if (cpf.Length != 11 || cpf.Distinct().Count() == 1) return false;

        int[] mult1 = [10, 9, 8, 7, 6, 5, 4, 3, 2];
        int[] mult2 = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];

        var soma = cpf.Take(9).Select((c, i) => (c - '0') * mult1[i]).Sum();
        var r = soma % 11;
        var d1 = r < 2 ? 0 : 11 - r;

        soma = cpf.Take(10).Select((c, i) => (c - '0') * mult2[i]).Sum();
        r = soma % 11;
        var d2 = r < 2 ? 0 : 11 - r;

        return cpf[9] - '0' == d1 && cpf[10] - '0' == d2;
    }
}
