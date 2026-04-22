using Microsoft.EntityFrameworkCore;
using TodoApi.Infrastructure.Data.Entities;

namespace TodoApi.Infrastructure.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<ListEntity> Lists => Set<ListEntity>();
    public DbSet<ItemEntity> Items => Set<ItemEntity>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ListEntity>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedOnAdd();
            e.Property(x => x.Name).HasMaxLength(FieldLengths.ListNameMax).IsRequired();
            e.HasMany(x => x.Items)
                .WithOne(x => x.List)
                .HasForeignKey(x => x.ListId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ItemEntity>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedOnAdd();
            e.Property(x => x.Title).HasMaxLength(FieldLengths.ItemTitleMax).IsRequired();
            e.HasIndex(x => new { x.ListId, x.SortOrder }).IsUnique();
        });
    }
}
