using CadastroPessoas.DTOs;

namespace CadastroPessoas.Services;

public interface IPessoaService
{
    Task<IEnumerable<PessoaDto>> ListarAsync();
    Task<PessoaDto?> ObterPorIdAsync(int id);
    Task<(bool Sucesso, string? Erro)> CriarAsync(PessoaDto dto);
    Task<(bool Sucesso, string? Erro)> AtualizarAsync(int id, PessoaDto dto);
    Task<(bool Sucesso, string? Erro)> RemoverAsync(int id);
}
