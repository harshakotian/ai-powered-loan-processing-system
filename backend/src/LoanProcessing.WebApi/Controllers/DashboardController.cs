using System.Threading.Tasks;
using MediatR;
using Microsoft.AspNetCore.Mvc;
using LoanProcessing.Application.LoanApplications.Queries.GetDashboardStats;

namespace LoanProcessing.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DashboardController : ControllerBase
{
    private readonly ISender _mediator;

    public DashboardController(ISender mediator)
    {
        _mediator = mediator;
    }

    [HttpGet("stats")]
    public async Task<ActionResult<DashboardStatsDto>> GetStats()
    {
        var result = await _mediator.Send(new GetDashboardStatsQuery());
        return Ok(result);
    }
}
