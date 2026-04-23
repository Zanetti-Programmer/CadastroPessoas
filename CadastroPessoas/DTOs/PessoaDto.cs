using CadastroPessoas.Models;
using System.ComponentModel.DataAnnotations;

namespace CadastroPessoas.DTOs;

public class PessoaDto
{
    public int Id { get; set; }

    [Required(ErrorMessage = "Nome é obrigatório")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "Nome deve ter entre 2 e 100 caracteres")]
    public string Nome { get; set; } = string.Empty;

    [Required(ErrorMessage = "Email é obrigatório")]
    [EmailAddress(ErrorMessage = "Email inválido")]
    [StringLength(200)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Data de nascimento é obrigatória")]
    public DateTime DataNascimento { get; set; }

    [StringLength(20)]
    public string? Telefone { get; set; }

    [StringLength(500)]
    public string? Observacoes { get; set; }

    public DateTime CriadoEm { get; set; }

    public static PessoaDto FromEntity(Pessoa p) => new()
    {
        Id = p.Id,
        Nome = p.Nome,
        Email = p.Email,
        DataNascimento = p.DataNascimento,
        Telefone = p.Telefone,
        Observacoes = p.Observacoes,
        CriadoEm = p.CriadoEm
    };

    public Pessoa ToEntity() => new()
    {
        Nome = Nome,
        Email = Email,
        DataNascimento = DataNascimento,
        Telefone = Telefone,
        Observacoes = Observacoes
    };
}
