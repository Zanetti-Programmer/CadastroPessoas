using CadastroPessoas.Models;
using Microsoft.EntityFrameworkCore;

namespace CadastroPessoas.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Pessoa> Pessoas => Set<Pessoa>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Pessoa>(entity =>
        {
            entity.HasIndex(p => p.Email).IsUnique();
            entity.HasIndex(p => p.Cpf).IsUnique().HasFilter("[Cpf] IS NOT NULL");
            entity.HasQueryFilter(p => p.ExcluidoEm == null);
        });
    }

    public override Task<int> SaveChangesAsync(CancellationToken ct = default)
    {
        var agora = DateTime.UtcNow;
        foreach (var entry in ChangeTracker.Entries<Pessoa>())
        {
            if (entry.State == EntityState.Added)
                entry.Entity.CriadoEm = agora;
            else if (entry.State == EntityState.Modified)
                entry.Entity.AtualizadoEm = agora;
        }
        return base.SaveChangesAsync(ct);
    }
}
