using Abp.Dependency;
using Abp.Domain.Repositories;
using Capstone.Domain;
using Microsoft.EntityFrameworkCore;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Production;

/// <summary>Earliest safe harvest date of a batch from its treatments' withdrawal periods (DEC-57). Computed on read.</summary>
public class TreatmentWithdrawal : ITransientDependency
{
    private readonly IRepository<ProductionLog, Guid> _logs;
    private readonly IRepository<StockApplicationDetail, Guid> _stockApplications;

    public TreatmentWithdrawal(IRepository<ProductionLog, Guid> logs, IRepository<StockApplicationDetail, Guid> stockApplications)
    {
        _logs = logs;
        _stockApplications = stockApplications;
    }

    /// <summary>Latest (EndDate or log date) + WithdrawalDays across the batch's stock applications; null when none has withdrawal days.</summary>
    public async Task<DateOnly?> EarliestSafeHarvestDateAsync(Guid batchId, TimeZoneInfo zone)
    {
        var rows = await (from l in _logs.GetAll()
                          join c in _stockApplications.GetAll() on l.Id equals c.Id
                          where l.BatchId == batchId && c.WithdrawalDays > 0
                          select new { l.ObservedAtUtc, c.EndDate, c.WithdrawalDays }).ToListAsync();
        return rows.Select(r => StockApplicationDetail.SafeHarvestDate(FarmClock.LocalDate(r.ObservedAtUtc, zone), r.EndDate, r.WithdrawalDays)).Max();
    }
}
