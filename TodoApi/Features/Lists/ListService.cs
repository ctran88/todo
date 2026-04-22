using Microsoft.EntityFrameworkCore;
using TodoApi.Infrastructure.Data;
using TodoApi.Infrastructure.Data.Entities;
using TodoApi.Infrastructure.Errors;

namespace TodoApi.Features.Lists;

public interface IListService
{
    Task<(IReadOnlyList<ListEntity> Items, int TotalCount)> GetPagedListsAsync(int offset, int limit, CancellationToken ct);
    Task<ListEntity> GetListAsync(int id, CancellationToken ct);
    Task<ListEntity> CreateAsync(string name, CancellationToken ct);
    Task UpdateAsync(int id, string name, CancellationToken ct);
    Task DeleteAsync(int id, CancellationToken ct);
}

public sealed class ListService(AppDbContext db) : IListService
{
    public async Task<(IReadOnlyList<ListEntity> Items, int TotalCount)> GetPagedListsAsync(
        int offset,
        int limit,
        CancellationToken ct)
    {
        var total = await db.Lists.AsNoTracking().CountAsync(ct);
        var lists = await db.Lists.AsNoTracking()
            .OrderBy(l => l.Id)
            .Skip(Math.Max(0, offset))
            .Take(limit)
            .ToListAsync(ct);

        return (lists, total);
    }

    public async Task<ListEntity> GetListAsync(int id, CancellationToken ct)
    {
        return await db.Lists.AsNoTracking()
                   .Where(l => l.Id == id)
                   .FirstOrDefaultAsync(ct) ?? throw new ListNotFoundException();
    }

    public async Task<ListEntity> CreateAsync(string name, CancellationToken ct)
    {
        var list = new ListEntity
        {
            Name = name.Trim(),
        };

        db.Lists.Add(list);
        await db.SaveChangesAsync(ct);

        return list;
    }

    public async Task UpdateAsync(int id, string name, CancellationToken ct)
    {
        var list = await db.Lists.FirstOrDefaultAsync(l => l.Id == id, ct) ?? throw new ListNotFoundException();
        list.Name = name.Trim();
        await db.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        var list = await db.Lists.FirstOrDefaultAsync(l => l.Id == id, ct) ?? throw new ListNotFoundException();
        db.Lists.Remove(list);
        await db.SaveChangesAsync(ct);
    }
}
