using CadastroPessoas.Models;
using System.ComponentModel.DataAnnotations;

namespace CadastroPessoas.DTOs;

public class PessoaDto
{
    public int Id { get; set; }

    [Required(ErrorMessage = "Nome é obrigatório")]
    [StringLength(100, MinimumLength = 2)]
    public string Nome { get; set; } = string.Empty;

    [Required(ErrorMessage = "Email é obrigatório")]
    [EmailAddress(ErrorMessage = "Email inválido")]
    [StringLength(200)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Data de nascimento é obrigatória")]
    public DateTime DataNascimento { get; set; }

    [StringLength(14)]
    public string? Cpf { get; set; }

    [StringLength(20)]
    public string? Telefone { get; set; }

    [StringLength(9)]
    public string? Cep { get; set; }

    [StringLength(200)]
    public string? Logradouro { get; set; }

    [StringLength(20)]
    public string? Numero { get; set; }

    [StringLength(100)]
    public string? Complemento { get; set; }

    [StringLength(100)]
    public string? Bairro { get; set; }

    [StringLength(100)]
    public string? Cidade { get; set; }

    [StringLength(2)]
    public string? Uf { get; set; }

    [StringLength(500)]
    public string? Observacoes { get; set; }

    public DateTime CriadoEm { get; set; }

    public static PessoaDto FromEntity(Pessoa p) => new()
    {
        Id = p.Id,
        Nome = p.Nome,
        Email = p.Email,
        DataNascimento = p.DataNascimento,
        Cpf = p.Cpf,
        Telefone = p.Telefone,
        Cep = p.Cep,
        Logradouro = p.Logradouro,
        Numero = p.Numero,
        Complemento = p.Complemento,
        Bairro = p.Bairro,
        Cidade = p.Cidade,
        Uf = p.Uf,
        Observacoes = p.Observacoes,
        CriadoEm = p.CriadoEm
    };

    public Pessoa ToEntity() => new()
    {
        Nome = Nome,
        Email = Email,
        DataNascimento = DataNascimento,
        Cpf = string.IsNullOrWhiteSpace(Cpf) ? null : Cpf,
        Telefone = Telefone,
        Cep = Cep,
        Logradouro = Logradouro,
        Numero = Numero,
        Complemento = Complemento,
        Bairro = Bairro,
        Cidade = Cidade,
        Uf = Uf,
        Observacoes = Observacoes
    };
}
