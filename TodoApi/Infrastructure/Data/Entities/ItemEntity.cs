namespace TodoApi.Infrastructure.Data.Entities;

public class ItemEntity
{
    public int Id { get; set; }
    public int ListId { get; set; }
    public ListEntity List { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public bool IsComplete { get; set; }
    public int SortOrder { get; set; }
}
