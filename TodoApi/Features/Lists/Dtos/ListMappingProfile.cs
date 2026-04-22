using AutoMapper;
using TodoApi.Infrastructure.Data.Entities;

namespace TodoApi.Features.Lists.Dtos;

internal sealed class ListMappingProfile : Profile
{
    public ListMappingProfile()
    {
        CreateMap<ListEntity, ListResponse>();
    }
}
