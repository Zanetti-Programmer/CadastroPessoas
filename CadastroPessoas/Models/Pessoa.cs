using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CadastroPessoas.Models;

public class Pessoa
{
    [Key] public int Id { get; set; }

    [Required][StringLength(100, MinimumLength = 2)]
    public string Nome { get; set; } = string.Empty;

    [Required][EmailAddress][StringLength(200)]
    public string Email { get; set; } = string.Empty;

    [Required][Column(TypeName = "date")]
    public DateTime DataNascimento { get; set; }

    [StringLength(14)] public string? Cpf { get; set; }
    [StringLength(20)] public string? Telefone { get; set; }

    // Endereço
    [StringLength(9)]   public string? Cep { get; set; }
    [StringLength(200)] public string? Logradouro { get; set; }
    [StringLength(20)]  public string? Numero { get; set; }
    [StringLength(100)] public string? Complemento { get; set; }
    [StringLength(100)] public string? Bairro { get; set; }
    [StringLength(100)] public string? Cidade { get; set; }
    [StringLength(2)]   public string? Uf { get; set; }

    [StringLength(500)] public string? Observacoes { get; set; }

    // Auditoria (preenchida automaticamente pelo DbContext)
    public DateTime  CriadoEm    { get; set; }
    public DateTime? AtualizadoEm { get; set; }
    public DateTime? ExcluidoEm  { get; set; }
}
