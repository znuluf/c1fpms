using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Compliance;
using Capstone.Domain;
using Capstone.Harvests;
using Capstone.Inventory;
using Capstone.Production;
using Capstone.Reports.Dto;
using Capstone.Sales;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Reports;

/// <summary>
/// Trace report for one batch (DEC-72, PNS/BAFS 338:2022) or one harvest lot code (DEC-84): the fry source and certificates, the feed and chemical lots used,
/// the harvests, and every sale and disposal of that harvest. Read-only: it adds no table and writes nothing. Voided logs,
/// feeding sessions and sales are not listed (the activity log keeps them). Missing optional data is returned as null and the
/// page shows "Not recorded".
/// </summary>
[AbpAuthorize(PermissionNames.Reports)]
public class TraceAppService : CapstoneAppServiceBase
{
    private readonly IRepository<PondBatch, Guid> _batches;
    private readonly IRepository<FeedingSession, Guid> _sessions;
    private readonly IRepository<StockMovement, Guid> _movements;
    private readonly IRepository<ProductionLog, Guid> _logs;
    private readonly IRepository<Harvest, Guid> _harvests;
    private readonly IRepository<SaleLine, Guid> _saleLines;
    private readonly IRepository<Sale, Guid> _sales;
    private readonly IRepository<ComplianceDocument, Guid> _documents;
    private readonly IRepository<InventoryLot, Guid> _stockLots;
    private readonly IRepository<Resources.FryDelivery, Guid> _deliveries;
    private readonly IRepository<WaterQualityMeasurement, Guid> _measurements;
    private readonly IRepository<Ponds.PondPreparationEntry, Guid> _preparationEntries;
    private readonly IRepository<Resources.HatcheryCertificate, Guid> _certificates;

    public TraceAppService(
        IRepository<PondBatch, Guid> batches,
        IRepository<FeedingSession, Guid> sessions,
        IRepository<StockMovement, Guid> movements,
        IRepository<ProductionLog, Guid> logs,
        IRepository<Harvest, Guid> harvests,
        IRepository<SaleLine, Guid> saleLines,
        IRepository<Sale, Guid> sales,
        IRepository<ComplianceDocument, Guid> documents,
        IRepository<InventoryLot, Guid> stockLots,
        IRepository<Resources.FryDelivery, Guid> deliveries,
        IRepository<WaterQualityMeasurement, Guid> measurements,
        IRepository<Ponds.PondPreparationEntry, Guid> preparationEntries,
        IRepository<Resources.HatcheryCertificate, Guid> certificates)
    {
        _certificates = certificates;
        _preparationEntries = preparationEntries;
        _stockLots = stockLots;
        _deliveries = deliveries;
        _measurements = measurements;
        _batches = batches;
        _sessions = sessions;
        _movements = movements;
        _logs = logs;
        _harvests = harvests;
        _saleLines = saleLines;
        _sales = sales;
        _documents = documents;
    }

    public virtual Task<BatchTraceDto> GetBatchTrace(Guid batchId) => BuildAsync(batchId, null);

    /// <summary>
    /// Trace report for one harvest lot code (DEC-84): what a customer, processor or BFAR quotes in a recall. Same sheet as the
    /// batch trace, limited to that harvest: feed fed up to its harvest day, treatments applied up to its harvest time (with
    /// a check of each withdrawal period against the harvest date), and only that harvest's sales and not-sold entries.
    /// </summary>
    public virtual async Task<BatchTraceDto> GetLotTrace(string lotCode)
    {
        var code = NormalizeLotCode(lotCode);
        if (code == null)
        {
            throw new UserFriendlyException("Enter a lot code, for example 26-0-24-03-07-02.");
        }

        // A Farm ID (A-LL-FF, three parts) names the farm, not one harvest: point to the list that finds all of its lot codes.
        if (System.Text.RegularExpressions.Regex.IsMatch(code, @"^\d-\d{2}-\d{2}$"))
        {
            throw new UserFriendlyException($"{code} is a Farm ID, not a lot code. Search it in Harvests to see this farm's lot codes, then open one here.");
        }

        var harvest = await _harvests.GetAll().AsNoTracking().Where(h => h.LotCode == code)
            .Select(h => new { h.Id, h.BatchId, h.HarvestedAtUtc }).FirstOrDefaultAsync()
            ?? throw new UserFriendlyException($"No harvest has the lot code {code}.");
        var zone = await Farm.GetTimeZoneAsync();
        return await BuildAsync(harvest.BatchId, new LotScope(harvest.Id, code, harvest.HarvestedAtUtc, FarmClock.LocalDate(harvest.HarvestedAtUtc, zone)));
    }

    /// <summary>Trims the typed code and accepts spaces, dashes or dots between the parts (26 0 24 03 07 02 → 26-0-24-03-07-02).</summary>
    public static string NormalizeLotCode(string lotCode)
    {
        if (string.IsNullOrWhiteSpace(lotCode))
        {
            return null;
        }

        var parts = lotCode.Trim().Split(new[] { '-', ' ', '.', '\u2013', '\u2014', '/' }, StringSplitOptions.RemoveEmptyEntries);
        return string.Join("-", parts);
    }

    /// <summary>The one harvest a lot trace is limited to.</summary>
    private sealed record LotScope(Guid HarvestId, string LotCode, DateTime HarvestedAtUtc, DateOnly HarvestDate);

    private async Task<BatchTraceDto> BuildAsync(Guid batchId, LotScope lot)
    {
        var batch = await _batches.GetAll().AsNoTracking()
            .Include(b => b.Pond)
            .Include(b => b.Cycle).ThenInclude(c => c.FryDelivery).ThenInclude(d => d.Hatchery)
            .FirstOrDefaultAsync(b => b.Id == batchId) ?? throw new UserFriendlyException("Batch not found.");
        var zone = await Farm.GetTimeZoneAsync();
        var today = FarmClock.Today(zone);
        var profile = await Farm.GetProfileAsync();

        var docs = await _documents.GetAll().AsNoTracking().Include(d => d.Preset)
            .Where(d => !d.IsArchived && d.Preset != null && d.Preset.Name == SaleAppService.BfarPreset).ToListAsync();
        var bfar = docs.Where(d => d.IsCurrent(today)).OrderByDescending(d => d.IssueDate).Select(d => d.DocumentNumber)
            .FirstOrDefault(n => !string.IsNullOrWhiteSpace(n));

        var dto = new BatchTraceDto
        {
            FarmName = profile.FarmName, BfarRegistrationNo = bfar, GeneratedAtUtc = DateTime.UtcNow,
            BatchId = batch.Id, BatchCode = batch.BatchCode, CycleCode = batch.Cycle?.CycleCode, PondCode = batch.Pond?.PondCode, BatchStatus = (int)batch.Status,
            Stocking = new TraceStockingDto
            {
                StockingDate = batch.StockingDate, PlStocked = batch.PlCountStocked, PondAreaM2 = batch.PondAreaM2AtStocking,
                FarmingSystem = (int?)batch.FarmingSystemAtStocking, ConstructionType = (int?)batch.ConstructionTypeAtStocking, DensityFlag = (int?)batch.DensityFlag,
                DensityPerM2 = batch.StockingDensityPerM2,
            },
        };

        var delivery = batch.Cycle?.FryDelivery;
        if (delivery != null)
        {
            dto.FrySource = new TraceFrySourceDto
            {
                DeliveryId = delivery.Id, HatcheryName = delivery.Hatchery?.Name, HatcheryShortCode = delivery.Hatchery?.ShortCode,
                BfarAccreditationNo = delivery.Hatchery?.BfarAccreditationNo, AccreditationStatus = (int)(delivery.Hatchery?.AccreditationStatus ?? Resources.AccreditationStatus.Unknown),
                FryReceiptNo = delivery.FryReceiptNo, DeliveryDate = delivery.DeliveryDate, PlAgeDays = delivery.PlAgeDays, PlReceived = delivery.PlReceived ?? 0,
                SfscNo = delivery.SfscNo,
                CertificationAtStocking = batch.HatcheryCertificationStatusAtStocking,
                AccreditationAtStocking = batch.HatcheryAccreditationId.HasValue
                    ? Production.Dto.StockingAccreditationDto.From(await _certificates.GetAll().AsNoTracking().FirstOrDefaultAsync(c => c.Id == batch.HatcheryAccreditationId.Value), batch.StockingDate)
                    : null,
            };
        }

        if (lot != null)
        {
            dto.LotCode = lot.LotCode;
            dto.LotHarvestId = lot.HarvestId;
            dto.LotHarvestDate = lot.HarvestDate;
        }

        await AddFeedAsync(dto, batchId, lot);
        await AddTreatmentsAsync(dto, batchId, zone, lot);
        await AddPreparationAsync(dto, batchId, zone);
        await AddHarvestsAndSalesAsync(dto, batchId, lot);
        return dto;
    }

    private async Task AddFeedAsync(BatchTraceDto dto, Guid batchId, LotScope lot)
    {
        // A lot can only contain feed given up to its harvest day. Feedings are numbered and often untimed (DEC-61), so the harvest day's
        // sessions are kept: they may have been fed before the harvest.
        var query = _sessions.GetAll().AsNoTracking().Where(s => s.BatchId == batchId);
        if (lot != null)
        {
            var harvestDay = lot.HarvestDate;
            query = query.Where(s => s.FeedDate <= harvestDay);
        }

        var sessions = await query
            .Select(s => new { s.Id, s.FeedDate, s.Status }).ToListAsync();
        dto.FeedingSessionsFed = sessions.Count(s => s.Status == FeedingStatus.Fed);
        dto.FeedingSessionsNotFed = sessions.Count(s => s.Status == FeedingStatus.NotFed);
        var dateOf = sessions.ToDictionary(s => s.Id, s => s.FeedDate);
        var ids = dateOf.Keys.ToList();
        if (ids.Count == 0)
        {
            return;
        }

        var moves = await _movements.GetAll().AsNoTracking().Include(m => m.Lot).ThenInclude(l => l.Item)
            .Where(m => m.FeedingSessionId != null && ids.Contains(m.FeedingSessionId.Value)).ToListAsync();
        dto.FeedLots = moves.GroupBy(m => m.LotId).Select(g =>
        {
            var first = g.First();
            var dates = g.Where(m => dateOf.ContainsKey(m.FeedingSessionId.Value)).Select(m => dateOf[m.FeedingSessionId.Value]).ToList();
            return new TraceFeedLotDto
            {
                Product = first.Lot.Item.DisplayName, FeedType = first.Lot.Item.FeedType, LotNumber = first.Lot.LotNumber, Supplier = first.Lot.Supplier,
                FirstFedOn = dates.Count > 0 ? dates.Min() : null, LastFedOn = dates.Count > 0 ? dates.Max() : null,
                Kg = g.Sum(m => Units.Convert(-m.Quantity, first.Lot.Item.Unit, "kg") ?? -m.Quantity),
                NeedsReconciliation = first.Lot.NeedsReconciliation,
            };
        }).Where(l => l.Kg != 0).OrderBy(l => l.FirstFedOn).ThenBy(l => l.Product).ToList();
    }

    private async Task AddTreatmentsAsync(BatchTraceDto dto, Guid batchId, TimeZoneInfo zone, LotScope lot)
    {
        // A lot can only contain what was applied up to its harvest time; a later application went to the shrimp left in the pond.
        var query = _logs.GetAll().AsNoTracking().Include(l => l.ChemicalApplication)
            .Where(l => l.BatchId == batchId && l.LogType == LogType.ChemicalApplication);
        if (lot != null)
        {
            var harvestedAt = lot.HarvestedAtUtc;
            query = query.Where(l => l.ObservedAtUtc <= harvestedAt);
        }

        var logs = await query.OrderBy(l => l.ObservedAtUtc).ToListAsync();
        var logIds = logs.Select(l => l.Id).ToList();
        if (logIds.Count == 0)
        {
            return;
        }

        var moves = await _movements.GetAll().AsNoTracking().Include(m => m.Lot).ThenInclude(l => l.Item)
            .Where(m => m.SourceLogId != null && logIds.Contains(m.SourceLogId.Value)).ToListAsync();
        foreach (var log in logs)
        {
            var detail = log.ChemicalApplication;
            var date = FarmClock.LocalDate(log.ObservedAtUtc, zone);
            var perLot = moves.Where(m => m.SourceLogId == log.Id).GroupBy(m => m.LotId).Where(g => g.Sum(m => m.Quantity) != 0).ToList();
            if (perLot.Count == 0)
            {
                // No stock was drawn (for example a log with no lot): still listed.
                dto.Treatments.Add(NewTreatment(date, detail, null, null, null, null, null, null, false));
                continue;
            }

            foreach (var g in perLot)
            {
                var stock = g.First().Lot;
                dto.Treatments.Add(NewTreatment(date, detail, stock.Item.DisplayName, stock.Item.ActiveIngredient,
                    InventoryItem.CategoryLabel(stock.Item.Category), stock.LotNumber, stock.Supplier, $"{-g.Sum(m => m.Quantity):0.###} {stock.Item.Unit}", stock.NeedsReconciliation));
            }
        }

        if (lot != null)
        {
            // The recall question: was any withdrawal period still running on the day this lot was harvested?
            foreach (var t in dto.Treatments)
            {
                t.WithdrawalNotMet = t.EarliestSafeHarvestDate > lot.HarvestDate;
            }

            dto.WithdrawalNotMetCount = dto.Treatments.Count(t => t.WithdrawalNotMet);
        }
    }

    /// <summary>Pond stock applied in the preparation round the batch was stocked from (DEC-201); always before any harvest.</summary>
    private async Task AddPreparationAsync(BatchTraceDto dto, Guid batchId, TimeZoneInfo zone)
    {
        var b = await _batches.GetAll().AsNoTracking().Where(x => x.Id == batchId).Select(x => new { x.PreparationRoundId, x.StockingDate }).FirstOrDefaultAsync();
        if (b?.PreparationRoundId == null)
        {
            return;
        }

        var entries = await _preparationEntries.GetAll().AsNoTracking().Where(e => e.RoundId == b.PreparationRoundId).ToListAsync();
        dto.PreparationEntryCount = entries.Count;
        var ids = entries.Select(e => e.Id).ToList();
        var moves = await _movements.GetAll().AsNoTracking().Include(m => m.Lot).ThenInclude(l => l.Item)
            .Where(m => m.PreparationEntryId != null && ids.Contains(m.PreparationEntryId.Value)).ToListAsync();
        foreach (var e in entries.OrderBy(e => e.ObservedAtUtc))
        {
            var date = FarmClock.LocalDate(e.ObservedAtUtc, zone);
            foreach (var g in moves.Where(m => m.PreparationEntryId == e.Id).GroupBy(m => m.LotId).Where(g => g.Sum(m => m.Quantity) != 0))
            {
                var stock = g.First().Lot;
                dto.PreparationInputs.Add(new TracePreparationInputDto
                {
                    Date = date, DaysBeforeStocking = b.StockingDate.HasValue ? b.StockingDate.Value.DayNumber - date.DayNumber : null,
                    ItemType = stock.Item.FeedType, Product = stock.Item.DisplayName, ActiveIngredient = stock.Item.ActiveIngredient,
                    LotNumber = stock.LotNumber, Supplier = stock.Supplier, Quantity = $"{-g.Sum(m => m.Quantity):0.###} {stock.Item.Unit}",
                    NeedsReconciliation = stock.NeedsReconciliation, Note = string.IsNullOrWhiteSpace(e.Description) ? null : e.Description,
                });
            }
        }
    }

    private static TraceTreatmentDto NewTreatment(DateOnly date, ChemicalApplicationDetail d, string product, string ingredient, string category, string lotNumber, string supplier, string quantity, bool needsReconciliation) => new()
    {
        Date = date, EndDate = d?.EndDate, Product = product, ActiveIngredient = ingredient, Category = category, LotNumber = lotNumber, Supplier = supplier, Quantity = quantity,
        NeedsReconciliation = needsReconciliation, Reason = d?.Reason, Dosage = d?.Dosage, DosageUnit = d?.DosageUnit, Method = d?.Method, WithdrawalDays = d?.WithdrawalDays, PrescriptionRef = d?.PrescriptionRef,
        EarliestSafeHarvestDate = d == null ? null : ChemicalApplicationDetail.SafeHarvestDate(date, d.EndDate, d.WithdrawalDays),
    };

    private async Task AddHarvestsAndSalesAsync(BatchTraceDto dto, Guid batchId, LotScope lot)
    {
        var onlyHarvest = lot?.HarvestId;
        var harvests = await _harvests.GetAll().AsNoTracking().Include(h => h.Disposals)
            .Where(h => h.BatchId == batchId && (onlyHarvest == null || h.Id == onlyHarvest)).OrderBy(h => h.HarvestedAtUtc).ToListAsync();
        dto.Harvests = harvests.Select(h => new TraceHarvestDto
        {
            HarvestId = h.Id, LotCode = h.LotCode, HarvestedAtUtc = h.HarvestedAtUtc, HarvestType = (int)h.HarvestType, TotalKg = h.TotalKg, DeadAtHarvest = h.DeadAtHarvest, FinalCount = h.FinalCount,
            QualityChecked = h.SmoothShell.HasValue || h.IntactAppendages.HasValue || h.NoNecrosis.HasValue,
        }).ToList();
        dto.HarvestedKg = harvests.Sum(h => h.TotalKg);
        dto.Disposals = harvests.SelectMany(h => h.Disposals).Select(d => new TraceDisposalDto { Reason = (int)d.Reason, Kg = d.Kg, Note = d.Note }).ToList();
        dto.DisposedKg = dto.Disposals.Sum(d => d.Kg);

        var harvestIds = harvests.Select(h => h.Id).ToList();
        if (harvestIds.Count > 0)
        {
            var lines = await _saleLines.GetAll().AsNoTracking().Where(l => harvestIds.Contains(l.HarvestId)).ToListAsync();
            var saleIds = lines.Select(l => l.SaleId).Distinct().ToList();
            var sales = await _sales.GetAll().AsNoTracking().Include(s => s.Customer).Include(s => s.Lines).Include(s => s.Payments)
                .Where(s => saleIds.Contains(s.Id)).ToDictionaryAsync(s => s.Id);
            dto.Sales = lines.Where(l => sales.ContainsKey(l.SaleId)).Select(l =>
            {
                var s = sales[l.SaleId];
                return new TraceSaleDto
                {
                    SaleId = s.Id, DispatchReceiptNo = s.DispatchReceiptNo, SaleDate = s.SaleDate, CustomerName = s.Customer?.Name,
                    Kg = l.Kg, CustomerAcceptedKg = l.CustomerAcceptedKg, Amount = l.Amount, PaymentStatus = (int)s.Status, Transporter = s.Transporter, DriverName = s.DriverName, PlateNo = s.PlateNo,
                    LoadedAtUtc = s.LoadedAtUtc, Destination = s.Destination, LocalTransportPermitNo = s.LocalTransportPermitNo, TemperatureNote = s.TemperatureNote,
                };
            }).OrderBy(x => x.SaleDate).ThenBy(x => x.DispatchReceiptNo).ToList();
            dto.SoldKg = dto.Sales.Sum(x => x.Kg);
        }

        dto.UnaccountedKg = Math.Max(0, dto.HarvestedKg - dto.SoldKg - dto.DisposedKg);

        if (lot != null)
        {
            // DEC-199: water out of the farm's range in the week before this lot was harvested, for the lot's completeness check.
            var weekBefore = lot.HarvestedAtUtc.AddDays(-7);
            var harvestedAt = lot.HarvestedAtUtc;
            dto.WaterOutOfRangeBeforeHarvest = await (from l in _logs.GetAll().AsNoTracking()
                                                      join m in _measurements.GetAll().AsNoTracking() on l.Id equals m.LogId
                                                      where l.BatchId == batchId && l.LogType == LogType.WaterQuality && l.ObservedAtUtc >= weekBefore && l.ObservedAtUtc <= harvestedAt && m.IsOutOfRange
                                                      select m.Id).CountAsync();
        }
    }

    // ---------------------------------------------------------------- DEC-199: search from any link, recall list

    /// <summary>
    /// Finds what a trace can start from: a harvest lot code, a dispatch receipt, a feed or treatment lot number, a fry delivery
    /// (hatchery receipt, SFSC or PL health certificate number) or a pond or batch code. Up to 25 matches.
    /// </summary>
    public virtual async Task<List<TraceSearchResultDto>> Search(string query)
    {
        var q = query?.Trim();
        if (string.IsNullOrEmpty(q) || q.Length < 2)
        {
            throw new UserFriendlyException("Enter at least 2 characters: a lot code, dispatch receipt, feed or treatment lot, hatchery receipt, or pond.");
        }

        var lotQ = NormalizeLotCode(q);
        var results = new List<TraceSearchResultDto>();
        var zone = await Farm.GetTimeZoneAsync();

        var harvests = await _harvests.GetAll().AsNoTracking().Include(h => h.Batch).ThenInclude(b => b.Pond)
            .Where(h => h.LotCode != null && (h.LotCode.Contains(lotQ) || h.LotCode.Contains(q)))
            .OrderByDescending(h => h.HarvestedAtUtc).Take(8).ToListAsync();
        results.AddRange(harvests.Select(h => new TraceSearchResultDto
        {
            Kind = "lot", Label = h.LotCode, LotCode = h.LotCode, Id = h.Id,
            Detail = $"Harvest lot · {h.Batch?.Pond?.PondCode} · {FarmClock.LocalDate(h.HarvestedAtUtc, zone):MMM d, yyyy} · {h.TotalKg:0.#} kg",
        }));

        var sales = await _sales.GetAll().AsNoTracking().Include(s => s.Customer)
            .Where(s => s.DispatchReceiptNo != null && s.DispatchReceiptNo.Contains(q))
            .OrderByDescending(s => s.SaleDate).Take(6).ToListAsync();
        if (sales.Count > 0)
        {
            var saleIds = sales.Select(s => s.Id).ToList();
            var lines = await (from l in _saleLines.GetAll().AsNoTracking()
                               join h in _harvests.GetAll().AsNoTracking() on l.HarvestId equals h.Id
                               where saleIds.Contains(l.SaleId)
                               select new { l.SaleId, h.LotCode, l.Kg }).ToListAsync();
            foreach (var sale in sales)
            {
                foreach (var line in lines.Where(l => l.SaleId == sale.Id && l.LotCode != null).GroupBy(l => l.LotCode))
                {
                    results.Add(new TraceSearchResultDto
                    {
                        Kind = "dispatch", Label = sale.DispatchReceiptNo, LotCode = line.Key, Id = sale.Id,
                        Detail = $"Dispatch to {sale.Customer?.Name} · {sale.SaleDate:MMM d, yyyy} · lot {line.Key} · {line.Sum(x => x.Kg):0.#} kg",
                    });
                }
            }
        }

        var stock = await _stockLots.GetAll().AsNoTracking().Include(l => l.Item)
            .Where(l => l.LotNumber != null && l.LotNumber.Contains(q))
            .OrderByDescending(l => l.ReceivedDate).Take(6).ToListAsync();
        results.AddRange(stock.Select(l => new TraceSearchResultDto
        {
            Kind = "stockLot", Label = l.LotNumber, Id = l.Id,
            Detail = $"{InventoryItem.CategoryLabel(l.Item.Category)} lot · {l.Item.DisplayName} · received {l.ReceivedDate:MMM d, yyyy}{(string.IsNullOrWhiteSpace(l.Supplier) ? "" : " from " + l.Supplier)}",
        }));

        var deliveries = await _deliveries.GetAll().AsNoTracking().Include(d => d.Hatchery)
            .Where(d => (d.FryReceiptNo != null && d.FryReceiptNo.Contains(q)) || (d.SfscNo != null && d.SfscNo.Contains(q)))
            .OrderByDescending(d => d.DeliveryDate).Take(5).ToListAsync();
        results.AddRange(deliveries.Select(d => new TraceSearchResultDto
        {
            Kind = "fryDelivery", Label = string.IsNullOrWhiteSpace(d.FryReceiptNo) ? d.SfscNo : d.FryReceiptNo, Id = d.Id,
            Detail = $"Fry delivery · {d.Hatchery?.Name} · received {d.DeliveryDate:MMM d, yyyy}",
        }));

        var batches = await _batches.GetAll().AsNoTracking().Include(b => b.Pond)
            .Where(b => b.BatchCode.Contains(q) || b.Pond.PondCode.Contains(q))
            .OrderByDescending(b => b.StockingDate).Take(6).ToListAsync();
        results.AddRange(batches.Select(b => new TraceSearchResultDto
        {
            Kind = "batch", Label = $"{b.Pond?.PondCode} · {b.BatchCode}", Id = b.Id,
            Detail = $"Pond batch · stocked {(b.StockingDate.HasValue ? b.StockingDate.Value.ToString("MMM d, yyyy") : "—")}",
        }));

        return results.Take(25).ToList();
    }

    /// <summary>
    /// The recall list (DEC-199) from a feed or treatment lot, or a fry delivery: the batches that received it, the harvest lots
    /// that can contain it (harvested on or after the first day it was fed or applied; for fry, every harvest of those batches)
    /// and every customer those lots went to.
    /// </summary>
    public virtual async Task<RecallDto> GetRecall(GetRecallInput input)
    {
        var zone = await Farm.GetTimeZoneAsync();
        var dto = new RecallDto { Source = input.Source, Id = input.Id, GeneratedAtUtc = DateTime.UtcNow };
        // Per batch: the first moment its harvests can contain the source (null: every harvest).
        var firstDay = new Dictionary<Guid, DateTime?>();
        var received = new Dictionary<Guid, (string Text, DateOnly? From, DateOnly? To)>();

        if (input.Source == "stockLot")
        {
            var stock = await _stockLots.GetAll().AsNoTracking().Include(l => l.Item).FirstOrDefaultAsync(l => l.Id == input.Id)
                        ?? throw new UserFriendlyException("That stock lot was not found. Search again.");
            dto.Title = $"{InventoryItem.CategoryLabel(stock.Item.Category)} lot {stock.LotNumber ?? "(no lot number)"}";
            dto.Detail = $"{stock.Item.DisplayName}{(string.IsNullOrWhiteSpace(stock.Supplier) ? "" : " from " + stock.Supplier)}, received {stock.ReceivedDate:MMM d, yyyy}";
            var all = await _movements.GetAll().AsNoTracking()
                .Where(m => m.LotId == stock.Id && (m.FeedingSessionId != null || m.SourceLogId != null || m.PreparationEntryId != null))
                .Select(m => new { m.Id, m.Type, m.ReversesMovementId, m.FeedingSessionId, m.SourceLogId, m.PreparationEntryId, m.BatchId, m.Quantity }).ToListAsync();
            // A usage later reversed (an edited or removed entry) did not reach the pond.
            var reversed = all.Where(m => m.ReversesMovementId != null).Select(m => m.ReversesMovementId.Value).ToHashSet();
            var moves = all.Where(m => m.Type == StockMovementType.Usage && !reversed.Contains(m.Id)).ToList();
            var entryIds = moves.Where(m => m.PreparationEntryId != null).Select(m => m.PreparationEntryId.Value).Distinct().ToList();
            var prepEntries = await _preparationEntries.GetAll().AsNoTracking().Where(e => entryIds.Contains(e.Id))
                .Select(e => new { e.Id, e.ObservedAtUtc }).ToDictionaryAsync(e => e.Id);
            var inPreparation = new HashSet<Guid>();
            var sessionIds = moves.Where(m => m.FeedingSessionId != null).Select(m => m.FeedingSessionId.Value).Distinct().ToList();
            var sessions = await _sessions.GetAll().AsNoTracking().Where(x => sessionIds.Contains(x.Id))
                .Select(x => new { x.Id, x.BatchId, x.FeedDate }).ToDictionaryAsync(x => x.Id);
            var logIds = moves.Where(m => m.SourceLogId != null).Select(m => m.SourceLogId.Value).Distinct().ToList();
            var logs = await _logs.GetAll().AsNoTracking().Where(l => logIds.Contains(l.Id))
                .Select(l => new { l.Id, l.BatchId, l.ObservedAtUtc }).ToDictionaryAsync(l => l.Id);
            var uses = moves.Select(m =>
            {
                if (m.FeedingSessionId != null && sessions.TryGetValue(m.FeedingSessionId.Value, out var se))
                {
                    // Feed fed on a day may be in a harvest that same day (feedings are often untimed, DEC-61).
                    return (Ok: true, BatchId: se.BatchId, Day: se.FeedDate, At: FarmClock.StartOfDayUtc(se.FeedDate, zone), Qty: -m.Quantity);
                }

                if (m.SourceLogId != null && logs.TryGetValue(m.SourceLogId.Value, out var lg))
                {
                    return (Ok: true, BatchId: lg.BatchId, Day: FarmClock.LocalDate(lg.ObservedAtUtc, zone), At: lg.ObservedAtUtc, Qty: -m.Quantity);
                }

                // Applied in pond preparation (DEC-201): reaches every harvest of the batch later stocked from that round.
                if (m.PreparationEntryId != null && m.BatchId != null && prepEntries.TryGetValue(m.PreparationEntryId.Value, out var pe))
                {
                    inPreparation.Add(m.BatchId.Value);
                    return (Ok: true, BatchId: m.BatchId.Value, Day: FarmClock.LocalDate(pe.ObservedAtUtc, zone), At: pe.ObservedAtUtc, Qty: -m.Quantity);
                }

                return (Ok: false, BatchId: Guid.Empty, Day: default(DateOnly), At: default(DateTime), Qty: 0m);
            }).Where(u => u.Ok && u.Qty != 0).ToList();
            foreach (var g in uses.GroupBy(u => u.BatchId))
            {
                firstDay[g.Key] = g.Min(u => u.At);
                var from = g.Min(u => u.Day);
                var to = g.Max(u => u.Day);
                var verb = stock.Item.Category == InventoryCategory.Feed ? "fed" : inPreparation.Contains(g.Key) ? "applied in pond preparation" : "applied";
                received[g.Key] = ($"{g.Sum(u => u.Qty):0.###} {stock.Item.Unit} {verb}, {from:MMM d}{(to != from ? $" to {to:MMM d}" : "")}", from, to);
            }
        }
        else if (input.Source == "fryDelivery")
        {
            var delivery = await _deliveries.GetAll().AsNoTracking().Include(d => d.Hatchery).FirstOrDefaultAsync(d => d.Id == input.Id)
                           ?? throw new UserFriendlyException("That fry delivery was not found. Search again.");
            dto.Title = $"Fry delivery {delivery.FryReceiptNo ?? delivery.SfscNo ?? ""}".Trim();
            dto.Detail = $"{delivery.Hatchery?.Name}, received {delivery.DeliveryDate:MMM d, yyyy}{(string.IsNullOrWhiteSpace(delivery.SfscNo) ? "" : ", SFSC " + delivery.SfscNo)}";
            var stocked = await _batches.GetAll().AsNoTracking().Where(b => b.Cycle.FryDeliveryId == delivery.Id)
                .Select(b => new { b.Id, b.PlCountStocked, b.StockingDate }).ToListAsync();
            foreach (var b in stocked)
            {
                firstDay[b.Id] = null;
                received[b.Id] = ($"{b.PlCountStocked ?? 0:N0} PL stocked", b.StockingDate, b.StockingDate);
            }
        }
        else
        {
            throw new UserFriendlyException("Choose a feed or treatment lot, or a fry delivery, to list a recall.");
        }

        var batchIds = firstDay.Keys.ToList();
        var batches = await _batches.GetAll().AsNoTracking().Include(b => b.Pond).Include(b => b.Cycle)
            .Where(b => batchIds.Contains(b.Id)).ToDictionaryAsync(b => b.Id);
        dto.Batches = batchIds.Where(batches.ContainsKey).Select(id => new RecallBatchDto
        {
            BatchId = id, PondCode = batches[id].Pond?.PondCode, BatchCode = batches[id].BatchCode, CycleCode = batches[id].Cycle?.CycleCode,
            Received = received[id].Text, From = received[id].From, To = received[id].To,
        }).OrderBy(b => b.PondCode).ThenBy(b => b.BatchCode).ToList();

        var harvests = (await _harvests.GetAll().AsNoTracking().Include(h => h.Disposals).Where(h => batchIds.Contains(h.BatchId)).ToListAsync())
            .Where(h => firstDay[h.BatchId] == null || h.HarvestedAtUtc >= firstDay[h.BatchId].Value)
            .OrderBy(h => h.HarvestedAtUtc).ToList();
        var harvestIds = harvests.Select(h => h.Id).ToList();
        var lines = await _saleLines.GetAll().AsNoTracking().Where(l => harvestIds.Contains(l.HarvestId)).ToListAsync();
        var saleIds = lines.Select(l => l.SaleId).Distinct().ToList();
        var sales = await _sales.GetAll().AsNoTracking().Include(x => x.Customer).Where(x => saleIds.Contains(x.Id)).ToDictionaryAsync(x => x.Id);
        var liveLines = lines.Where(l => sales.ContainsKey(l.SaleId)).ToList();

        dto.Lots = harvests.Select(h =>
        {
            var sold = liveLines.Where(l => l.HarvestId == h.Id).Sum(l => l.Kg);
            var notSold = h.Disposals.Sum(d => d.Kg);
            return new RecallLotDto
            {
                HarvestId = h.Id, LotCode = h.LotCode, PondCode = batches.TryGetValue(h.BatchId, out var b) ? b.Pond?.PondCode : null,
                HarvestedAtUtc = h.HarvestedAtUtc, Kg = h.TotalKg, SoldKg = sold, NotSoldKg = notSold, UnaccountedKg = Math.Max(0, h.TotalKg - sold - notSold),
            };
        }).ToList();
        var lotOf = harvests.ToDictionary(h => h.Id, h => h.LotCode);
        dto.Customers = liveLines.Select(l =>
        {
            var s = sales[l.SaleId];
            return new RecallCustomerDto
            {
                CustomerName = s.Customer?.Name, ContactPerson = s.Customer?.ContactPerson, Phone = s.Customer?.Phone, SaleId = s.Id,
                DispatchReceiptNo = s.DispatchReceiptNo, SaleDate = s.SaleDate, LotCode = lotOf[l.HarvestId], Kg = l.Kg,
            };
        }).OrderBy(c => c.CustomerName).ThenBy(c => c.SaleDate).ToList();
        dto.HarvestedKg = dto.Lots.Sum(l => l.Kg);
        dto.SoldKg = dto.Lots.Sum(l => l.SoldKg);
        dto.NotSoldKg = dto.Lots.Sum(l => l.NotSoldKg);
        dto.UnaccountedKg = dto.Lots.Sum(l => l.UnaccountedKg);
        return dto;
    }
}
