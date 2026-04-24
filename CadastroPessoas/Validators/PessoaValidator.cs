using CadastroPessoas.DTOs;
using FluentValidation;
using System.Text.RegularExpressions;

namespace CadastroPessoas.Validators;

public class PessoaValidator : AbstractValidator<PessoaDto>
{
    public PessoaValidator()
    {
        RuleFor(x => x.Nome)
            .NotEmpty().WithMessage("Nome é obrigatório.")
            .MinimumLength(2).WithMessage("Nome deve ter pelo menos 2 caracteres.")
            .MaximumLength(100);

        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("E-mail é obrigatório.")
            .EmailAddress().WithMessage("E-mail inválido.")
            .MaximumLength(200);

        RuleFor(x => x.DataNascimento)
            .NotEmpty().WithMessage("Data de nascimento é obrigatória.")
            .Must(d => CalcularIdade(d) >= 18).WithMessage("A pessoa deve ter pelo menos 18 anos.");

        RuleFor(x => x.Cpf)
            .Must(cpf => string.IsNullOrWhiteSpace(cpf) || ValidarCpf(cpf))
            .WithMessage("CPF inválido.");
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
        var v = Regex.Replace(cpf, @"\D", "");
        if (v.Length != 11 || v.Distinct().Count() == 1) return false;
        int[] m1 = [10, 9, 8, 7, 6, 5, 4, 3, 2];
        int[] m2 = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
        var s = v.Take(9).Select((c, i) => (c - '0') * m1[i]).Sum();
        var r = s % 11; var d1 = r < 2 ? 0 : 11 - r;
        s = v.Take(10).Select((c, i) => (c - '0') * m2[i]).Sum();
        r = s % 11; var d2 = r < 2 ? 0 : 11 - r;
        return v[9] - '0' == d1 && v[10] - '0' == d2;
    }
}
