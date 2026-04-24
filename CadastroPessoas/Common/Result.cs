namespace CadastroPessoas.Common;

public record Result(bool Sucesso, string? Erro = null, int? Id = null)
{
    public static Result Ok(int? id = null) => new(true, null, id);
    public static Result Fail(string e)     => new(false, e);
}
