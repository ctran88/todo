namespace TodoApi.Infrastructure.Data.Entities;

public class ListEntity
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public ICollection<ItemEntity> Items { get; set; } = [];
}
