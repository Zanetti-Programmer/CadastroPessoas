using CadastroPessoas.Data;
using CadastroPessoas.DTOs;
using CadastroPessoas.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;

namespace CadastroPessoas.Tests.Services;

public class PessoaServiceTests : IDisposable
{
    private readonly AppDbContext _context;
    private readonly PessoaService _service;

    public PessoaServiceTests()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        _context = new AppDbContext(options);
        _service = new PessoaService(_context, NullLogger<PessoaService>.Instance);
    }

    public void Dispose() => _context.Dispose();

    private static PessoaDto DtoValido(string email = "teste@exemplo.com", string cpf = "") => new()
    {
        Nome = "João Silva",
        Email = email,
        DataNascimento = new DateTime(1990, 1, 1),
        Cpf = cpf
    };

    [Fact]
    public async Task CriarAsync_DadosValidos_RetornaSucesso()
    {
        var result = await _service.CriarAsync(DtoValido());

        Assert.True(result.Sucesso);
        Assert.Null(result.Erro);
        Assert.Equal(1, await _context.Pessoas.CountAsync());
    }

    [Fact]
    public async Task CriarAsync_EmailDuplicado_RetornaErro()
    {
        await _service.CriarAsync(DtoValido("dup@exemplo.com"));

        var result = await _service.CriarAsync(DtoValido("dup@exemplo.com"));

        Assert.False(result.Sucesso);
        Assert.Contains("e-mail", result.Erro, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task CriarAsync_MenorDeIdade_RetornaErro()
    {
        var dto = DtoValido();
        dto.DataNascimento = DateTime.Today.AddYears(-17);

        var result = await _service.CriarAsync(dto);

        Assert.False(result.Sucesso);
        Assert.Contains("18 anos", result.Erro, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task CriarAsync_CpfInvalido_RetornaErro()
    {
        var dto = DtoValido(cpf: "111.111.111-11");

        var result = await _service.CriarAsync(dto);

        Assert.False(result.Sucesso);
        Assert.Contains("CPF", result.Erro, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task RemoverAsync_SoftDelete_NaoAparececNaListagem()
    {
        await _service.CriarAsync(DtoValido());
        var pessoa = (await _service.ListarAsync()).First();

        await _service.RemoverAsync(pessoa.Id);

        var lista = await _service.ListarAsync();
        Assert.Empty(lista);
    }
}
