using System;
using System.Threading;
using System.Threading.Tasks;
using MediatR;
using Microsoft.EntityFrameworkCore;
using LoanProcessing.Application.Common.Interfaces;
using LoanProcessing.Domain.Enums;

namespace LoanProcessing.Application.LoanApplications.Commands.UpdateLoanStatus;

public record UpdateLoanStatusCommand(Guid Id, LoanStatus Status) : IRequest<bool>;

public class UpdateLoanStatusCommandHandler : IRequestHandler<UpdateLoanStatusCommand, bool>
{
    private readonly IApplicationDbContext _context;

    public UpdateLoanStatusCommandHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<bool> Handle(UpdateLoanStatusCommand request, CancellationToken cancellationToken)
    {
        var app = await _context.LoanApplications
            .FirstOrDefaultAsync(a => a.Id == request.Id, cancellationToken);

        if (app == null)
            return false;

        app.Status = request.Status;
        app.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }
}
