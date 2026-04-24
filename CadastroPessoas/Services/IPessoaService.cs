using CadastroPessoas.Common;
using CadastroPessoas.DTOs;

namespace CadastroPessoas.Services;

public interface IPessoaService
{
    Task<IEnumerable<PessoaDto>> ListarAsync(CancellationToken ct = default);
    Task<PessoaDto?> ObterPorIdAsync(int id, CancellationToken ct = default);
    Task<Result> CriarAsync(PessoaDto dto, CancellationToken ct = default);
    Task<Result> AtualizarAsync(int id, PessoaDto dto, CancellationToken ct = default);
    Task<Result> RemoverAsync(int id, CancellationToken ct = default);
    Task<Result> RestaurarAsync(int id, CancellationToken ct = default);
}
