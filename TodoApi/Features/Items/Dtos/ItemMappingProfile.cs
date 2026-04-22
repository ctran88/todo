using AutoMapper;
using TodoApi.Infrastructure.Data.Entities;

namespace TodoApi.Features.Items.Dtos;

internal sealed class ItemMappingProfile : Profile
{
    public ItemMappingProfile()
    {
        CreateMap<ItemEntity, ItemResponse>();
    }
}
