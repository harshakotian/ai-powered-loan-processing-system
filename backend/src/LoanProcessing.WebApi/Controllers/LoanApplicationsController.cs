using System;
using System.Collections.Generic;
using System.Text.Json;
using System.Threading.Tasks;
using MediatR;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using LoanProcessing.Application.Common.Interfaces;
using LoanProcessing.Application.LoanApplications.Commands.CreateLoanApplication;
using LoanProcessing.Application.LoanApplications.Commands.UpdateLoanStatus;
using LoanProcessing.Application.LoanApplications.Queries.GetLoanApplicationById;
using LoanProcessing.Application.LoanApplications.Queries.GetLoanApplicationsList;
using LoanProcessing.Domain.Enums;

namespace LoanProcessing.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LoanApplicationsController : ControllerBase
{
    private readonly ISender _mediator;
    private readonly IOpenAiService _openAiService;
    private readonly IApplicationDbContext _context;

    public LoanApplicationsController(ISender mediator, IOpenAiService openAiService, IApplicationDbContext context)
    {
        _mediator = mediator;
        _openAiService = openAiService;
        _context = context;
    }

    [HttpPost]
    public async Task<ActionResult<Guid>> Create(CreateLoanApplicationCommand command)
    {
        var id = await _mediator.Send(command);
        return Ok(id);
    }

    [HttpGet]
    public async Task<ActionResult<List<LoanApplicationSummaryDto>>> GetList(
        [FromQuery] string? search, 
        [FromQuery] LoanStatus? status)
    {
        var result = await _mediator.Send(new GetLoanApplicationsListQuery(search, status));
        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<LoanApplicationDetailDto>> GetById(Guid id)
    {
        var result = await _mediator.Send(new GetLoanApplicationByIdQuery(id));
        if (result == null)
        {
            return NotFound();
        }
        return Ok(result);
    }

    [HttpPut("{id}/status")]
    public async Task<ActionResult> UpdateStatus(Guid id, [FromBody] UpdateStatusRequest request)
    {
        var result = await _mediator.Send(new UpdateLoanStatusCommand(id, request.Status));
        if (!result)
        {
            return NotFound();
        }
        return NoContent();
    }

    [HttpPost("{id}/chat")]
    public async Task<ActionResult<string>> Chat(Guid id, [FromBody] ChatRequest request)
    {
        var app = await _context.LoanApplications
            .Include(a => a.Customer)
            .Include(a => a.AssessmentResult)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (app == null || app.Customer == null)
        {
            return NotFound("Loan application context not found.");
        }

        var reply = await _openAiService.ChatAboutLoanAsync(
            request.HistoryJson ?? "[]", 
            request.Message, 
            app, 
            app.Customer
        );

        return Ok(new ChatResponse { Reply = reply });
    }
}

public class UpdateStatusRequest
{
    public LoanStatus Status { get; set; }
}

public class ChatRequest
{
    public string Message { get; set; } = string.Empty;
    public string? HistoryJson { get; set; }
}

public class ChatResponse
{
    public string Reply { get; set; } = string.Empty;
}
