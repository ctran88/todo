using AutoMapper;
using Microsoft.AspNetCore.Mvc;
using TodoApi.Features.Items;
using TodoApi.Features.Items.Dtos;
using TodoApi.Features.Lists.Dtos;
using TodoApi.Infrastructure.Api;

namespace TodoApi.Features.Lists;

[ApiController]
[Route("api/lists")]
public sealed class ListsController(IListService listService, IItemService itemService, IMapper mapper) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<ListResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResponse<ListResponse>>> GetLists(
        [FromQuery] GetListsQuery query,
        CancellationToken ct)
    {
        var offset = query.Offset ?? 0;
        var limit = query.Limit ?? GetListsQuery.DefaultLimit;
        var (lists, totalCount) = await listService.GetPagedListsAsync(offset, limit, ct);

        var dto = mapper.Map<List<ListResponse>>(lists);
        return Ok(new PagedResponse<ListResponse>(dto, totalCount));
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(ListResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ListResponse>> GetList(int id, CancellationToken ct)
    {
        var list = await listService.GetListAsync(id, ct);

        var dto = mapper.Map<ListResponse>(list);
        return Ok(dto);
    }

    [HttpGet("{listId:int}/items")]
    [ProducesResponseType(typeof(PagedResponse<ItemResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PagedResponse<ItemResponse>>> GetItems(
        int listId,
        [FromQuery] GetListItemsQuery query,
        CancellationToken ct)
    {
        var offset = query.Offset ?? 0;
        var limit = query.Limit ?? GetListItemsQuery.DefaultLimit;
        var (items, totalCount) = await itemService.GetPagedItemsAsync(listId, offset, limit, ct);

        var dto = mapper.Map<List<ItemResponse>>(items);
        return Ok(new PagedResponse<ItemResponse>(dto, totalCount));
    }

    [HttpPost]
    [ProducesResponseType(typeof(ListResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ListResponse>> Create([FromBody] CreateListRequest body, CancellationToken ct)
    {
        var list = await listService.CreateAsync(body.Name, ct);

        var dto = mapper.Map<ListResponse>(list);
        return Created($"/api/lists/{list.Id}", dto);
    }

    [HttpPatch("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> Update(int id, [FromBody] UpdateListRequest body, CancellationToken ct)
    {
        await listService.UpdateAsync(id, body.Name, ct);
        return NoContent();
    }

    [HttpPut("{listId:int}/items/order")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> ReorderItems(int listId, [FromBody] ReorderItemsRequest body, CancellationToken ct)
    {
        try
        {
            await itemService.ReorderItemsAsync(listId, body.OrderedItemIds ?? [], ct);
            return NoContent();
        }
        catch (ArgumentException e)
        {
            return BadRequest(
                new ValidationProblemDetails(
                    new Dictionary<string, string[]>
                    {
                        { nameof(ReorderItemsRequest.OrderedItemIds), [e.Message] },
                    }));
        }
    }

    [HttpPost("{listId:int}/items")]
    [ProducesResponseType(typeof(ItemResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ItemResponse>> CreateItem(int listId, [FromBody] CreateItemRequest body, CancellationToken ct)
    {
        var item = await itemService.CreateAsync(listId, body.Title, ct);

        var dto = mapper.Map<ItemResponse>(item);
        return Created($"/api/lists/{item.ListId}/items/{item.Id}", dto);
    }

    [HttpPatch("{listId:int}/items/{itemId:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> UpdateItem(int listId, int itemId, [FromBody] UpdateItemRequest body, CancellationToken ct)
    {
        await itemService.UpdateItemAsync(listId, itemId, body.Title, body.IsComplete, ct);
        return NoContent();
    }

    [HttpDelete("{listId:int}/items/{itemId:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult> DeleteItem(int listId, int itemId, CancellationToken ct)
    {
        await itemService.DeleteItemAsync(listId, itemId, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult> Delete(int id, CancellationToken ct)
    {
        await listService.DeleteAsync(id, ct);
        return NoContent();
    }

}
