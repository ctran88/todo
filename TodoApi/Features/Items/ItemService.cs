using Microsoft.EntityFrameworkCore;
using TodoApi.Infrastructure.Data;
using TodoApi.Infrastructure.Data.Entities;
using TodoApi.Infrastructure.Errors;

namespace TodoApi.Features.Items;

public interface IItemService
{
    Task<ItemEntity> GetItemForListAsync(int listId, int itemId, CancellationToken ct);
    Task<(IReadOnlyList<ItemEntity> Items, int TotalCount)> GetPagedItemsAsync(int listId, int offset, int limit, CancellationToken ct);
    Task<ItemEntity> CreateAsync(int listId, string title, CancellationToken ct);
    Task UpdateItemAsync(int listId, int itemId, string? title, bool? isComplete, CancellationToken ct);
    Task ReorderItemsAsync(int listId, int[] orderedItemIds, CancellationToken ct);
    Task DeleteItemAsync(int listId, int itemId, CancellationToken ct);
}

public sealed class ItemService(AppDbContext db) : IItemService
{
    public async Task<ItemEntity> GetItemForListAsync(int listId, int itemId, CancellationToken ct)
    {
        return await db.Items.FirstOrDefaultAsync(i => i.Id == itemId && i.ListId == listId, ct) ?? throw new ItemNotFoundException();
    }

    public async Task<(IReadOnlyList<ItemEntity> Items, int TotalCount)> GetPagedItemsAsync(
        int listId,
        int offset,
        int limit,
        CancellationToken ct)
    {
        var listExists = await db.Lists.AsNoTracking().AnyAsync(l => l.Id == listId, ct);
        if (!listExists)
        {
            throw new ListNotFoundException();
        }

        var o = Math.Max(0, offset);
        var total = await db.Items.AsNoTracking().CountAsync(i => i.ListId == listId, ct);

        var rows = await db.Items.AsNoTracking()
            .Where(i => i.ListId == listId)
            .OrderBy(i => i.SortOrder)
            .Skip(o)
            .Take(limit)
            .ToListAsync(ct);

        return (rows, total);
    }

    public async Task<ItemEntity> CreateAsync(int listId, string title, CancellationToken ct)
    {
        var listExists = await db.Lists.AnyAsync(l => l.Id == listId, ct);
        if (!listExists)
        {
            throw new ListNotFoundException();
        }

        var maxOrder = await db.Items
            .Where(i => i.ListId == listId)
            .MaxAsync(i => (int?)i.SortOrder, ct) ?? -1;

        var item = new ItemEntity
        {
            ListId = listId,
            Title = title.Trim(),
            IsComplete = false,
            SortOrder = maxOrder + 1,
        };

        db.Items.Add(item);
        await db.SaveChangesAsync(ct);

        return item;
    }

    public async Task UpdateItemAsync(int listId, int itemId, string? title, bool? isComplete, CancellationToken ct)
    {
        var item = await GetItemForListAsync(listId, itemId, ct);

        if (title is not null)
        {
            item.Title = title.Trim();
        }

        if (isComplete.HasValue)
        {
            item.IsComplete = isComplete.Value;
        }

        await db.SaveChangesAsync(ct);
    }

    public async Task ReorderItemsAsync(int listId, int[] orderedItemIds, CancellationToken ct)
    {
        if (orderedItemIds.Length == 0)
        {
            throw new ArgumentException("Ordered item IDs cannot be empty.");
        }

        var list = await db.Lists
            .Include(l => l.Items)
            .FirstOrDefaultAsync(l => l.Id == listId, ct) ?? throw new ListNotFoundException();

        var existingIds = list.Items.Select(i => i.Id).ToHashSet();
        var requested = new HashSet<int>(orderedItemIds);
        if (requested.Count != orderedItemIds.Length || !requested.SetEquals(existingIds))
        {
            throw new ArgumentException("The ordered ID list must contain each of this list's item IDs exactly once.");
        }

        var orderIndex = orderedItemIds.Select((id, i) => (id, i)).ToDictionary(x => x.id, x => x.i);

        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        var i = 0;
        foreach (var item in list.Items)
        {
            item.SortOrder = -1 - i++;
        }
        await db.SaveChangesAsync(ct);

        foreach (var item in list.Items)
        {
            item.SortOrder = orderIndex[item.Id];
        }
        await db.SaveChangesAsync(ct);

        await transaction.CommitAsync(ct);
    }

    public async Task DeleteItemAsync(int listId, int itemId, CancellationToken ct)
    {
        var item = await GetItemForListAsync(listId, itemId, ct);

        db.Items.Remove(item);
        await db.SaveChangesAsync(ct);
    }
}
