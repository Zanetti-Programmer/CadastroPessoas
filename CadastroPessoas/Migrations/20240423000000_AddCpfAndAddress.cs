using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CadastroPessoas.Migrations;

public partial class AddCpfAndAddress : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(name: "Cpf",         table: "Pessoas", type: "nvarchar(14)",  maxLength: 14,  nullable: true);
        migrationBuilder.AddColumn<string>(name: "Cep",         table: "Pessoas", type: "nvarchar(9)",   maxLength: 9,   nullable: true);
        migrationBuilder.AddColumn<string>(name: "Logradouro",  table: "Pessoas", type: "nvarchar(200)", maxLength: 200, nullable: true);
        migrationBuilder.AddColumn<string>(name: "Numero",      table: "Pessoas", type: "nvarchar(20)",  maxLength: 20,  nullable: true);
        migrationBuilder.AddColumn<string>(name: "Complemento", table: "Pessoas", type: "nvarchar(100)", maxLength: 100, nullable: true);
        migrationBuilder.AddColumn<string>(name: "Bairro",      table: "Pessoas", type: "nvarchar(100)", maxLength: 100, nullable: true);
        migrationBuilder.AddColumn<string>(name: "Cidade",      table: "Pessoas", type: "nvarchar(100)", maxLength: 100, nullable: true);
        migrationBuilder.AddColumn<string>(name: "Uf",          table: "Pessoas", type: "nvarchar(2)",   maxLength: 2,   nullable: true);

        migrationBuilder.CreateIndex(
            name: "IX_Pessoas_Cpf",
            table: "Pessoas",
            column: "Cpf",
            unique: true,
            filter: "[Cpf] IS NOT NULL");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex(name: "IX_Pessoas_Cpf", table: "Pessoas");
        migrationBuilder.DropColumn(name: "Cpf",         table: "Pessoas");
        migrationBuilder.DropColumn(name: "Cep",         table: "Pessoas");
        migrationBuilder.DropColumn(name: "Logradouro",  table: "Pessoas");
        migrationBuilder.DropColumn(name: "Numero",      table: "Pessoas");
        migrationBuilder.DropColumn(name: "Complemento", table: "Pessoas");
        migrationBuilder.DropColumn(name: "Bairro",      table: "Pessoas");
        migrationBuilder.DropColumn(name: "Cidade",      table: "Pessoas");
        migrationBuilder.DropColumn(name: "Uf",          table: "Pessoas");
    }
}
