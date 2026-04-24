# Cadastro de Pessoas

Aplicação CRUD de cadastro de pessoas desenvolvida como avaliação técnica.

## Stack

| Camada | Tecnologia |
|---|---|
| Web framework | ASP.NET Core MVC 8 (.NET 8) |
| ORM | Entity Framework Core 8 |
| Banco de dados | Microsoft SQL Server 2022 |
| Front-end | Knockout.js 3.5 (MVVM) + Bootstrap 5.3 |
| Validação | FluentValidation 11 |
| Logging | Serilog (console + arquivo rotativo diário) |
| Documentação da API | Swagger / OpenAPI (ambiente Development) |
| Testes | xUnit + EF Core InMemory |

---

## Funcionalidades

- **CRUD completo** — criar, listar, editar e excluir pessoas
- **Soft delete com Undo** — exclusão lógica (`ExcluidoEm`); toast com botão "Desfazer" disponível por 5 segundos
- **Audit trail automático** — `CriadoEm` e `AtualizadoEm` preenchidos automaticamente pelo `DbContext`
- **Validação dupla** — FluentValidation no servidor + validação em tempo real no cliente
- **Busca de CEP automática** — integração com ViaCEP; dispara ao completar 8 dígitos
- **Máscara de campos** — CPF, telefone e CEP com formatação em tempo real via bindings Knockout
- **Validação de CPF** — algoritmo de dígitos verificadores no cliente e no servidor
- **Idade mínima de 18 anos** — validada em ambas as camadas
- **Paginação e ordenação** — por nome, e-mail e data de nascimento
- **Busca com debounce** — 300ms de espera antes de filtrar
- **Avatar com iniciais** — cor determinística por hash do nome
- **Badge de idade** — verde (≤40), amarelo (41–60), azul (60+)
- **Skeleton loading** — 5 linhas animadas substituem o spinner durante o carregamento
- **Modal de confirmação** — substitui o `confirm()` nativo do browser
- **Feedback inline de erros** — erros do servidor são mapeados diretamente no campo responsável

---

## Como executar

### Pré-requisitos

- [.NET 8 SDK](https://dotnet.microsoft.com/download)
- SQL Server (Express ou instância completa)

### 1. Configurar a connection string

Edite `CadastroPessoas/appsettings.json`:

```json
"ConnectionStrings": {
  "DefaultConnection": "Server=.\\SQLEXPRESS;Database=CadastroPessoas;Trusted_Connection=True;TrustServerCertificate=True"
}
```

Ajuste `Server=` conforme sua instância:

| Instância | Valor |
|---|---|
| SQL Server Express local | `.\SQLEXPRESS` |
| SQL Server Developer/padrão | `.` ou `localhost` |
| SQL Server em outra máquina | `servidor\instancia` |

### 2. Executar

```bash
cd CadastroPessoas
dotnet run
```

O banco de dados e todas as migrações são aplicados automaticamente na primeira execução.

### 3. Acessar

- **Aplicação:** `https://localhost:7xxx` (porta exibida no terminal)
- **Swagger UI:** `https://localhost:7xxx/swagger` (somente em Development)
- **Logs:** pasta `logs/app-YYYYMMDD.log`

---

## Rodando com Docker

### Pré-requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

### Subir com um comando

```bash
docker-compose up --build
```

Isso inicia dois contêineres:

| Serviço | Imagem | Porta |
|---|---|---|
| `sqlserver` | `mcr.microsoft.com/mssql/server:2022-latest` | 1433 |
| `app` | build local (multi-stage) | 8080 |

O `app` aguarda o SQL Server estar saudável antes de iniciar (healthcheck). As migrações são aplicadas automaticamente.

**Acesso:** `http://localhost:8080`

### Parar e limpar

```bash
docker-compose down          # para os contêineres
docker-compose down -v       # para e remove o volume de dados
```

---

## Testes

```bash
dotnet test CadastroPessoas.Tests
```

### Cobertura dos testes

| Teste | Cenário |
|---|---|
| `CriarAsync_DadosValidos_RetornaSucesso` | Cadastro com dados corretos persiste no banco |
| `CriarAsync_EmailDuplicado_RetornaErro` | Segundo cadastro com mesmo e-mail é rejeitado |
| `CriarAsync_MenorDeIdade_RetornaErro` | Pessoa com menos de 18 anos é rejeitada |
| `CriarAsync_CpfInvalido_RetornaErro` | CPF com dígitos verificadores inválidos é rejeitado |
| `RemoverAsync_SoftDelete_NaoAparececNaListagem` | Pessoa excluída não aparece na listagem mas permanece no banco |

---

## Estrutura do projeto

```
CadastroPessoas.sln
├── CadastroPessoas/
│   ├── Common/
│   │   └── Result.cs                  # padrão Result (sucesso/erro/id)
│   ├── Controllers/
│   │   ├── HomeController.cs          # entrega a view principal
│   │   └── Api/
│   │       └── PessoasController.cs   # endpoints REST (GET, POST, PUT, DELETE, restaurar)
│   ├── Data/
│   │   └── AppDbContext.cs            # DbContext com query filter (soft delete) e audit trail
│   ├── DTOs/
│   │   └── PessoaDto.cs               # contrato de entrada/saída da API
│   ├── Middleware/
│   │   └── ExceptionMiddleware.cs     # captura exceções não tratadas, retorna JSON 500
│   ├── Migrations/                    # migrações EF Core (aplicadas automaticamente)
│   ├── Models/
│   │   └── Pessoa.cs                  # entidade de domínio com audit trail e soft delete
│   ├── Services/
│   │   ├── IPessoaService.cs          # interface do serviço
│   │   └── PessoaService.cs           # lógica de negócio + Serilog
│   ├── Validators/
│   │   └── PessoaValidator.cs         # FluentValidation (nome, e-mail, CPF, idade mínima)
│   ├── Views/
│   │   └── Home/Index.cshtml          # SPA com bindings Knockout
│   ├── wwwroot/
│   │   ├── css/site.css               # estilos + animações (skeleton, flash, fadeout)
│   │   └── js/pessoas.viewmodel.js    # ViewModel Knockout completo
│   ├── appsettings.json
│   └── Program.cs                     # bootstrap: Serilog, FluentValidation, Swagger, Middleware
│
├── CadastroPessoas.Tests/
│   └── Services/
│       └── PessoaServiceTests.cs      # 5 testes com EF Core InMemory
│
├── Dockerfile                         # build multi-stage (sdk → runtime)
└── docker-compose.yml                 # app + sqlserver com healthcheck
```

---

## Decisões técnicas

### Sem camada de repositório
O EF Core já implementa os padrões Repository e Unit of Work por meio do `DbContext`. Adicionar repositórios genéricos sobre o EF seria uma abstração sem ganho neste cenário.

### Result pattern em vez de exceções
Operações de negócio retornam `Result(bool Sucesso, string? Erro, int? Id)` em vez de lançar exceções. Isso torna o fluxo explícito e evita o uso de exceções para controle de fluxo esperado (ex: e-mail duplicado).

### Soft delete com filtro global
`ExcluidoEm DateTime?` na entidade + `HasQueryFilter(p => p.ExcluidoEm == null)` no `DbContext`. Todas as queries ignoram registros excluídos automaticamente. `RestaurarAsync` usa `IgnoreQueryFilters()` para acessá-los.

### Audit trail no DbContext
`CriadoEm` e `AtualizadoEm` são preenchidos no `SaveChangesAsync` do `DbContext`, não nos services. Um único ponto de controle garante consistência independentemente de como a entidade for salva.

### Validação dupla e mapeamento de erro
FluentValidation valida no servidor antes de qualquer acesso ao banco. O cliente valida em tempo real (sem round-trip). Erros de unicidade retornados pelo servidor (e-mail/CPF duplicado) são mapeados diretamente no campo correspondente, não apenas no toast.

### Assets locais (sem CDN)
Bootstrap e Knockout.js estão em `wwwroot/lib/`. A aplicação funciona em ambientes sem acesso à internet (ex: redes corporativas internas, contêineres sem saída externa).

---

## O que eu melhoraria com mais tempo

- **Paginação server-side** — a paginação atual é client-side (todos os registros são carregados de uma vez). Com volume real de dados seria necessário `Skip`/`Take` na query e um endpoint com parâmetros de página.
- **Filtros avançados** — além do campo de busca por nome/e-mail, adicionar filtros por UF, faixa etária e data de cadastro para bases maiores.
- **Autenticação e autorização** — o sistema não tem controle de acesso. Em produção seria necessário ASP.NET Core Identity ou integração com um IdP (Azure AD, Keycloak).
- **Testes de integração** — os testes atuais usam EF InMemory, que não valida constraints do banco. Testes contra um SQL Server real (via Testcontainers) dariam maior confiança nas migrations e nos índices únicos.
- **CI/CD** — pipeline no GitHub Actions para rodar build + testes a cada push, com deploy automático via Docker para um ambiente de staging.
