using System;
using System.Threading;
using System.Threading.Channels;
using System.Threading.Tasks;

namespace LoanProcessing.Infrastructure.Services;

public class InMemoryQueueChannel
{
    private readonly Channel<Guid> _channel;

    public InMemoryQueueChannel()
    {
        // Unbounded channel for simplicity; backpressure not an issue for local demo
        _channel = Channel.CreateUnbounded<Guid>(new UnboundedChannelOptions
        {
            SingleReader = true,
            SingleWriter = false
        });
    }

    public async Task WriteAsync(Guid loanApplicationId, CancellationToken cancellationToken = default)
    {
        await _channel.Writer.WriteAsync(loanApplicationId, cancellationToken);
    }

    public async Task<Guid> ReadAsync(CancellationToken cancellationToken = default)
    {
        return await _channel.Reader.ReadAsync(cancellationToken);
    }

    public bool TryRead(out Guid loanApplicationId)
    {
        return _channel.Reader.TryRead(out loanApplicationId);
    }

    public IAsyncEnumerable<Guid> ReadAllAsync(CancellationToken cancellationToken = default)
    {
        return _channel.Reader.ReadAllAsync(cancellationToken);
    }
}
