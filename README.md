# Cadastro de Pessoas

Aplicação CRUD de cadastro de pessoas desenvolvida como avaliação técnica.

## Stack

- **ASP.NET Core MVC 8** – framework web
- **Entity Framework Core 8** – ORM / persistência
- **Microsoft SQL Server** – banco de dados relacional
- **Knockout.js 3.5** – MVVM no front-end

## Como executar

### Pré-requisitos

- [.NET 8 SDK](https://dotnet.microsoft.com/download)
- SQL Server (LocalDB, Express ou instância completa)

### Configurar a connection string

Edite `CadastroPessoas/appsettings.json`:

```json
"DefaultConnection": "Server=(localdb)\\mssqllocaldb;Database=CadastroPessoas;Trusted_Connection=True;TrustServerCertificate=True"
```

Para SQL Server local instalado, substitua por:

```
Server=.;Database=CadastroPessoas;Trusted_Connection=True;TrustServerCertificate=True
```

### Executar

```bash
cd CadastroPessoas
dotnet run
```

O banco de dados é criado automaticamente na primeira execução (`db.Database.Migrate()`).

---

## Organização do projeto

```
CadastroPessoas/
├── Controllers/
│   ├── HomeController.cs          # entrega a SPA (Index.cshtml)
│   └── Api/
│       └── PessoasController.cs   # endpoints REST consumidos pelo Knockout
├── Data/
│   └── AppDbContext.cs            # DbContext + configuração do modelo
├── DTOs/
│   └── PessoaDto.cs               # contrato de entrada/saída da API
├── Migrations/                    # migrações EF Core
├── Models/
│   └── Pessoa.cs                  # entidade de domínio
├── Services/
│   ├── IPessoaService.cs          # interface do serviço
│   └── PessoaService.cs           # lógica de negócio
├── Views/
│   └── Home/Index.cshtml          # página única com bindings Knockout
└── wwwroot/
    ├── css/site.css
    └── js/pessoas.viewmodel.js    # ViewModel Knockout (MVVM)
```

## Decisões técnicas

### Camada de serviço sem repositório
Optei por não criar uma camada de repositório: o EF Core já implementa o padrão Repository + Unit of Work por meio do `DbContext`. Adicionar repositórios genéricos sobre o EF seria uma abstração sem ganho prático neste cenário.

### DTO separado do Model
`PessoaDto` serve como contrato público da API. Isso evita expor propriedades de infraestrutura (`CriadoEm`, `AtualizadoEm`) no payload de entrada e simplifica a validação via Data Annotations.

### Validação dupla
As regras de negócio (email único, idade mínima de 18 anos) são verificadas tanto no lado do cliente (Knockout.js) quanto no servidor (`PessoaService`). A validação no servidor é a autoritativa; a do cliente apenas evita round-trips desnecessários.

### Unique Index no banco
O e-mail único é garantido por índice na camada de banco de dados (`HasIndex(p => p.Email).IsUnique()`), além da verificação programática no service — defesa em profundidade.

### Knockout.js (SPA leve)
A interface é uma Single Page simples: uma única view (`Index.cshtml`) com um ViewModel Knockout que gerencia listagem, formulário e estado. Isso elimina recarregamentos de página e demonstra o uso do padrão MVVM declarativo que o Knockout propõe.

### Migration inclusa no projeto
A migration `InitialCreate` foi adicionada ao repositório para que o banco seja criado automaticamente em `dotnet run` sem necessidade de executar `dotnet ef database update` manualmente.

---

## O que eu melhoraria com mais tempo

- **Testes unitários** para `PessoaService` (xUnit + EF Core InMemory)
- **Paginação** na listagem para grandes volumes
- **Máscara de telefone** no front-end
- **Soft delete** em vez de exclusão física
- **FluentValidation** para centralizar regras de validação de forma mais expressiva
- **Logging estruturado** com Serilog
- **HTTPS** com certificado em ambiente de produção devidamente configurado
