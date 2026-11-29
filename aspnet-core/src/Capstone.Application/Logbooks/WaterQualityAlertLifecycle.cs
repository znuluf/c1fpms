using Abp.Dependency;
using Abp.Domain.Repositories;
using Capstone.Production;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Logbooks;

public class WaterQualityAlertLifecycle : ITransientDependency
{
    private readonly IRepository<ProductionLog, Guid> _logs;
    private readonly IRepository<WaterQualityMeasurement, Guid> _measurements;

    public WaterQualityAlertLifecycle(
        IRepository<ProductionLog, Guid> logs,
        IRepository<WaterQualityMeasurement, Guid> measurements)
    {
        _logs = logs;
        _measurements = measurements;
    }

    public async Task ReconcileAsync(Guid batchId, IEnumerable<string> parameterCodes)
    {
        var codes = parameterCodes.Where(code => !string.IsNullOrWhiteSpace(code)).Distinct().ToList();
        if (codes.Count == 0)
        {
            return;
        }

        var rows = await (from log in _logs.GetAll()
                          join measurement in _measurements.GetAll() on log.Id equals measurement.LogId
                          where log.BatchId == batchId && codes.Contains(measurement.ParameterCode)
                          select new
                          {
                              log.Id,
                              log.ObservedAtUtc,
                              log.CreatorUserId,
                              Measurement = measurement,
                          }).ToListAsync();
        var inRange = rows.Where(row => !row.Measurement.IsOutOfRange).ToList();

        foreach (var alert in rows.Where(row => row.Measurement.IsOutOfRange))
        {
            var followUp = inRange
                .Where(row => row.Measurement.ParameterCode == alert.Measurement.ParameterCode && row.ObservedAtUtc > alert.ObservedAtUtc)
                .OrderBy(row => row.ObservedAtUtc)
                .FirstOrDefault();

            var resolvedAtUtc = followUp?.ObservedAtUtc;
            var resolutionLogId = followUp?.Id;
            var resolvedByUserId = followUp?.CreatorUserId;
            if (alert.Measurement.ResolvedAtUtc == resolvedAtUtc
                && alert.Measurement.ResolutionLogId == resolutionLogId
                && alert.Measurement.ResolvedByUserId == resolvedByUserId)
            {
                continue;
            }

            alert.Measurement.ResolvedAtUtc = resolvedAtUtc;
            alert.Measurement.ResolutionLogId = resolutionLogId;
            alert.Measurement.ResolvedByUserId = resolvedByUserId;
        }
    }
}
