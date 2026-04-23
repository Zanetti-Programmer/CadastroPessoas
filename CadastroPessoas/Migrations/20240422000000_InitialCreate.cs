using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CadastroPessoas.Migrations;

public partial class InitialCreate : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Pessoas",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Nome = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                Email = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                DataNascimento = table.Column<DateTime>(type: "date", nullable: false),
                Telefone = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                Observacoes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                CriadoEm = table.Column<DateTime>(type: "datetime2", nullable: false),
                AtualizadoEm = table.Column<DateTime>(type: "datetime2", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Pessoas", x => x.Id);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Pessoas_Email",
            table: "Pessoas",
            column: "Email",
            unique: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "Pessoas");
    }
}
