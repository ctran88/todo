using FluentValidation;
using TodoApi.Infrastructure.Data;

namespace TodoApi.Features.Lists.Dtos;

public record UpdateListRequest(string Name);

public sealed class UpdateListRequestValidator : AbstractValidator<UpdateListRequest>
{
    public UpdateListRequestValidator()
    {
        RuleFor(x => x.Name)
            .Cascade(CascadeMode.Stop)
            .Must(name => !string.IsNullOrWhiteSpace(name))
            .WithMessage("Name is required.")
            .Must(name => (name ?? "").Trim().Length <= FieldLengths.ListNameMax)
            .WithMessage($"Name must be at most {FieldLengths.ListNameMax} characters.");
    }
}
