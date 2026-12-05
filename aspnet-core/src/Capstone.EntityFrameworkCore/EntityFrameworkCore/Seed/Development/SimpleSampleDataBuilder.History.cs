using Capstone.Domain;
using Capstone.Farms;
using Capstone.Harvests;
using Capstone.Inventory;
using Capstone.Ponds;
using Capstone.Production;
using Capstone.ReferenceData;
using Capstone.Resources;
using Capstone.Sales;
using System;
using System.Collections.Generic;
using System.Linq;

namespace Capstone.EntityFrameworkCore.Seed.Development;

/// <summary>
/// DEC-200: four earlier cycles on the same three ponds (Feb and Sep 2024, Feb and Sep 2025), finished and closed, so the
/// Cycle report, its "farm usual" values and the cycles comparison have a history to work from. Each batch is logged day
/// by day as a farm following its culture plan would: four feedings a day with tray checks from 2025 on, DO and pH
/// morning and afternoon, temperature daily, salinity and ammonia weekly, growth samples every ten days, losses with their
/// causes, a treatment in the wet seasons, a partial and a total harvest, and paid sales. Results vary by season, pond and
/// hatchery, with a few missed entries, so averages, ranges and gaps look like a real farm's. Fixed random seed: every
/// reseed gives the same data.
/// </summary>
public partial class SimpleSampleDataBuilder
{
    private sealed record HistoryCycle(DateOnly Stocking, int Days, string Code, bool WetSeason, bool Trays, decimal Quality);

    private static readonly HistoryCycle[] HistoryCycles =
    {
        new(new DateOnly(2024, 2, 5), 80, "2024-02-GSH-01", false, false, 1.00m),
        new(new DateOnly(2024, 9, 9), 86, "2024-09-SNA-01", true, false, 0.90m),
        new(new DateOnly(2025, 2, 3), 78, "2025-02-GSH-01", false, true, 1.04m),
        new(new DateOnly(2025, 9, 8), 88, "2025-09-RDX-01", true, true, 0.93m),
    };

    private static readonly string[] FeedTimes = { "06:00", "10:00", "14:00", "18:00" };

    private void SeedHistory(List<Pond> ponds, HatcherySource[] hatcheries, InventoryItem[] feeds, InventoryItem probiotic)
    {
        var rng = new Random(20240205);
        var treatment = new InventoryItem
        {
            TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Antibiotic", Brand = "VetTest", ProductName = "Oxytetracycline 50%",
            Code = "OTC", Unit = "kg", ActiveIngredient = "Oxytetracycline", DefaultWithdrawalDays = 21, ReorderLevel = 0, PackSize = 1m, PackLabel = "pack",
        };
        _context.InventoryItems.Add(treatment);
        _context.SaveChanges();

        var drNo = new Dictionary<int, int>();
        var lotNo = new Dictionary<(int Year, int Pond), int>();

        for (var c = 0; c < HistoryCycles.Length; c++)
        {
            var hc = HistoryCycles[c];
            var hatchery = hatcheries[c];
            var stocking = hc.Stocking;
            var harvestDay = stocking.AddDays(hc.Days);

            // Results per pond for this cycle: the season and hatchery set the level, each pond varies around it.
            var results = Plans.Select((p, i) =>
            {
                var q = hc.Quality * (decimal)(0.94 + rng.NextDouble() * 0.12);
                return (Survival: Math.Clamp(Math.Round(p.Survival * q, 3), 0.55m, 0.86m),
                        // Never below 21 g at the end, so the partial harvest a few days earlier is 18 g or more (DEC-210).
                        Abw: Math.Max(21m, Math.Round(p.AbwG * (hc.Days / (decimal)CultureDays) * (0.92m + (q - 0.9m) * 0.6m), 1)),
                        Fcr: Math.Round(p.Fcr / q * (hc.WetSeason ? 1.06m : 1m), 2));
            }).ToArray();
            var pls = Plans.Select((p, i) => (long)(ponds[i].AreaM2 * p.Density * (decimal)(0.95 + rng.NextDouble() * 0.1))).ToArray();
            var schedules = Plans.Select((p, i) => HistoryFeedSchedule(pls[i] * results[i].Survival * results[i].Abw / 1000m * results[i].Fcr, hc.Days)).ToArray();

            // Feed bought for the cycle, one lot per code, a few days before the ponds start on it.
            var lots = new InventoryLot[FeedCodes.Length];
            for (var s = 0; s < FeedCodes.Length; s++)
            {
                var f = FeedCodes[s];
                var date = stocking.AddDays(Math.Max(-3, f.FromDoc - 5));
                var need = schedules.Sum(x => x.Sum(d => Portions(d.Kg).SelectMany(pk => Split(d.Doc, pk)).Where(pk => pk.Stage == s).Sum(pk => pk.Kg)));
                lots[s] = Receive(feeds[s], $"{f.LotPrefix}-{date:yyMMdd}", Packs(need, f.Pack) + f.Pack, Math.Round(f.CostPhp * (1m + (stocking.Year - 2024) * 0.04m), 2), date);
            }

            var probioticLot = Receive(probiotic, $"PB-{stocking.AddDays(-8):yyMMdd}", 20m, 900m, stocking.AddDays(-8));
            var (limeLot, chlorineLot) = PrepStock(stocking.AddDays(-17), Plans);
            var treatmentLot = hc.WetSeason ? Receive(treatment, $"OTC-{stocking.AddDays(30):yyMMdd}", 3m, 2400m, stocking.AddDays(30)) : null;

            var plTotal = pls.Sum();
            var delivery = new FryDelivery
            {
                TenantId = _t, CreatorUserId = _ownerId, HatcheryId = hatchery.Id, FryReceiptNo = $"HB-{hatchery.ShortCode}-{stocking:yyMMdd}", DeliveryDate = stocking, PlAgeDays = 12,
                PlReceived = plTotal + 2500, CostPhp = Math.Round((plTotal + 2500) * (0.33m + (stocking.Year - 2024) * 0.02m), 0),
                SfscNo = $"SFSC-{stocking.Year}-{hatchery.ShortCode}-{stocking:MMdd}",
                StockingFinishedAtUtc = Local(stocking, 11), StockingFinishedByUserId = _ownerId, ReceivedAtUtc = Local(stocking, 5),
            };
            _context.FryDeliveries.Add(delivery);
            _context.SaveChanges();
            _context.FryDeliveryShortfalls.Add(new FryDeliveryShortfall { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = delivery.Id, Reason = ShortfallReason.DeadOnArrival, Count = 2500, Note = "Dead in the bags on arrival" });
            _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = delivery.Id, Status = FryDeliveryStatus.Ordered, ChangedAtUtc = Local(stocking.AddDays(-14), 10) });
            _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _techId, DeliveryId = delivery.Id, Status = FryDeliveryStatus.Received, ChangedAtUtc = Local(stocking, 5) });

            var cycle = new ProductionCycle { TenantId = _t, CreatorUserId = _ownerId, CycleCode = hc.Code, Status = CycleStatus.Active, FryDeliveryId = delivery.Id };
            _context.ProductionCycles.Add(cycle);
            _context.SaveChanges();

            var waterPlan = new List<WaterScheduleItem>
            {
                new() { Code = ParameterCodes.DO, Times = 2 }, new() { Code = ParameterCodes.PH, Times = 2 }, new() { Code = ParameterCodes.Temperature },
                new() { Code = ParameterCodes.Salinity, PeriodDays = 7 }, new() { Code = ParameterCodes.Tan, PeriodDays = 7 },
            };

            for (var i = 0; i < Plans.Length; i++)
            {
                var plan = Plans[i];
                var pond = ponds[i];
                var pl = pls[i];
                var res = results[i];
                var letter = ((char)('A' + i)).ToString();
                var round = new PondPreparationRound
                {
                    TenantId = _t, CreatorUserId = _techId, PondId = pond.Id, StartedAtUtc = Local(stocking.AddDays(-16), 8),
                    PreparedAtUtc = Local(stocking.AddDays(-4), 15), PreparedByUserId = _techId, UsedAtUtc = Local(stocking, 7),
                };
                _context.PondPreparationRounds.Add(round);
                _context.SaveChanges();
                _context.PondPreparationEntries.Add(new PondPreparationEntry { TenantId = _t, CreatorUserId = _techId, RoundId = round.Id, ObservedAtUtc = Local(stocking.AddDays(-16), 9), Description = "Drained and dried; filled with filtered seawater." });

                var band = _context.DensityBands.FirstOrDefault(b => b.FarmingSystem == FarmingSystem.Intensive && b.ConstructionType == plan.Type);
                var batch = new PondBatch
                {
                    TenantId = _t, CreatorUserId = _ownerId, CycleId = cycle.Id, PondId = pond.Id, PreparationRoundId = round.Id, Letter = letter, BatchCode = $"{cycle.CycleCode}-{letter}",
                    Status = BatchStatus.Stocked, StockedAtUtc = Local(stocking, 7, 30 + i * 10), StockingDate = stocking, PondAreaM2AtStocking = pond.AreaM2,
                    PlCountStocked = pl, AcclimationMinutes = 60, InitialSurvivalEstimatePct = 95,
                    FarmingSystemAtStocking = FarmingSystem.Intensive, ConstructionTypeAtStocking = plan.Type, DensityFlag = band?.Judge(pl / pond.AreaM2),
                    TargetHarvestAbwG = 16m, MaxCultureDays = 90,
                    HatcheryCertificationStatusAtStocking = CertificationAt(hatchery, stocking).Text,
                    HatcheryAccreditationId = CertificationAt(hatchery, stocking).Id,
                };
                _context.PondBatches.Add(batch);
                _context.SaveChanges();
                PrepApplications(round, batch.Id, pond.AreaM2, plan.Type, Local(stocking.AddDays(-12), 9), Local(stocking.AddDays(-5), 14), limeLot, chlorineLot, probioticLot);

                // DEC-198: the culture plan the batch followed.
                _context.BatchCulturePlans.Add(new BatchCulturePlan
                {
                    TenantId = _t, CreatorUserId = _ownerId, BatchId = batch.Id, EffectiveFrom = stocking, FeedingTimes = string.Join(",", FeedTimes),
                    TrayCheckEveryFeeding = hc.Trays, WaterScheduleJson = WaterSchedule.Write(waterPlan),
                });

                var facts = new BatchFacts { PlCountStocked = pl, PondAreaM2 = pond.AreaM2, StockingDate = stocking };
                Water(batch, Local(stocking.AddDays(-1), 16), LogType.PreStockingWaterQuality, 0);

                // A partial harvest about three weeks before the end in two of the three ponds; the rest at the end.
                // Ponds A and C sell part of the crop a few days before the total harvest, at market size (18 g or more).
                var partialDoc = i == 1 ? 0 : hc.Days - 4 - i;
                var abwAt = new Func<int, decimal>(doc => Math.Max(0.05m, Math.Round(res.Abw * (decimal)Math.Pow((double)doc / hc.Days, 1.8), 2)));
                var partialKg = partialDoc > 0 ? Math.Round(pl * 0.22m * res.Survival * abwAt(partialDoc) / 1000m, 1) : 0m;

                // ---- Feeding, four times a day; trays checked after each feeding from 2025 ----
                var trayBias = (i == 1 ? 4 : 0) + (hc.WetSeason ? 2 : 0);
                foreach (var (doc, kg) in schedules[i])
                {
                    var day = stocking.AddDays(doc);
                    var portions = Portions(kg);
                    for (var n = 1; n <= FeedTimes.Length; n++)
                    {
                        // About 1 feeding in 60 was not entered: a gap in the daily records.
                        if (rng.Next(60) == 0)
                        {
                            continue;
                        }

                        var hour = FeedingHours[n - 1];
                        var session = new FeedingSession
                        {
                            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _techId, BatchId = batch.Id, FeedDate = day, Session = n, Status = FeedingStatus.Fed,
                            FedAtTime = $"{hour:00}:00", ClientRequestId = Guid.NewGuid(),
                        };
                        if (hc.Trays && rng.Next(14) != 0)
                        {
                            // Two trays per pond; leftover rises later in the cycle and on hot afternoons.
                            var late = doc > hc.Days * 0.6 ? 3 : 0;
                            var a = Math.Clamp(rng.Next(0, 9) + trayBias + late + (n == 3 ? 2 : 0) - 3, 0, 40);
                            var b = Math.Clamp(a + rng.Next(-3, 4), 0, 40);
                            session.TrayLeftoverPct = $"{a},{b}";
                            session.TrayStatus = a + b > 0 ? FeedingTrayStatus.Leftover : FeedingTrayStatus.Cleared;
                        }

                        _context.FeedingSessions.Add(session);
                        foreach (var (stage, part) in Split(doc, portions[n - 1]).Where(x => x.Kg > 0))
                        {
                            Move(lots[stage], Local(day, hour), StockMovementType.Usage, -part, batch.Id, session.Id);
                            facts.CumulativeFeedKg += part;
                        }
                    }
                }

                // ---- Water: DO and pH at dawn and mid-afternoon, temperature daily, salinity and TAN weekly ----
                for (var doc = 1; doc < hc.Days; doc++)
                {
                    var day = stocking.AddDays(doc);
                    if (rng.Next(25) == 0)
                    {
                        continue; // a day nobody tested
                    }

                    var growth = (decimal)doc / hc.Days;
                    var dawnLow = rng.Next(hc.WetSeason ? 18 : 40) == 0;
                    var amDo = dawnLow ? Math.Round(3.2m + (decimal)rng.NextDouble() * 0.6m, 1) : Math.Round(4.4m + (decimal)rng.NextDouble() * 0.9m - growth * 0.3m, 1);
                    var amPh = Math.Round(7.6m + (decimal)rng.NextDouble() * 0.3m, 1);
                    var temp = Math.Round((hc.WetSeason ? 27.6m : 28.8m) + (decimal)rng.NextDouble() * 1.6m, 1);
                    var am = new List<(string, decimal)> { (ParameterCodes.DO, amDo), (ParameterCodes.PH, amPh), (ParameterCodes.Temperature, temp) };
                    if (doc % 7 == 0)
                    {
                        am.Add((ParameterCodes.Salinity, Math.Round((hc.WetSeason ? 14m : 20m) + (decimal)rng.NextDouble() * 4m, 0)));
                        am.Add((ParameterCodes.Tan, Math.Round(0.2m + growth * (i == 1 ? 1.1m : 0.7m) + (decimal)rng.NextDouble() * 0.2m, 2)));
                    }

                    var amLog = Readings(batch, Local(day, 5, 30), dawnLow ? "Low DO at dawn; extra aerator on until 8 AM." : null, am.ToArray());
                    if (dawnLow)
                    {
                        ActionTaken(amLog, Local(day, 6), "Extra aerator switched on; morning feed reduced.");
                    }

                    if (rng.Next(12) != 0)
                    {
                        var pmPh = Math.Round(amPh + 0.35m + (decimal)rng.NextDouble() * (hc.WetSeason ? 0.4m : 0.25m), 1);
                        Readings(batch, Local(day, 15), null, (ParameterCodes.DO, Math.Round(7.0m + (decimal)rng.NextDouble() * 1.4m, 1)), (ParameterCodes.PH, pmPh));
                    }
                }

                // ---- Growth samples every ten days ----
                for (var d = 10; d < hc.Days; d += 10)
                {
                    var abw = abwAt(d);
                    var log = Log(batch, Local(stocking.AddDays(d), 9), LogType.GrowthSampling);
                    var weight = Math.Round(abw * 100m, 1);
                    var abwG = IndicatorCalculator.Abw(weight, 100);
                    _context.GrowthSamplingDetails.Add(new GrowthSamplingDetail { Id = log.Id, TenantId = _t, SampleCount = 100, TotalSampleWeightG = weight, AbwG = abwG });
                    facts.GrowthSamples.Add(new GrowthSampleFact { Date = stocking.AddDays(d), ObservedAtUtc = log.ObservedAtUtc, AbwG = abwG });
                }

                // ---- Probiotic every two weeks ----
                for (var d = 7; d < hc.Days; d += 14)
                {
                    var kg = Math.Ceiling(pond.AreaM2 / 1000m) / 2m;
                    var log = Log(batch, Local(stocking.AddDays(d), 10), LogType.ChemicalApplication);
                    _context.ChemicalApplicationDetails.Add(new ChemicalApplicationDetail { Id = log.Id, TenantId = _t, Reason = "Water and gut probiotic", Dosage = Math.Round(kg * 10000m / pond.AreaM2, 2), DosageUnit = "kg/ha", Method = "Activated in pond water, broadcast" });
                    Move(probioticLot, log.ObservedAtUtc, StockMovementType.Usage, -kg, batch.Id, sourceLogId: log.Id);
                }

                // ---- Losses: total deaths match the survival, shared between causes and days ----
                var lost = (long)(pl * (1m - res.Survival));
                var counted = (long)(lost * 0.18m); // most losses are never seen; the counted ones are logged
                var events = new List<(int Doc, decimal Share, MortalityCause Cause, string Note)>
                {
                    (5, 0.25m, MortalityCause.Others, "Stress after PL stocking"),
                    (hc.Days / 2, 0.30m, hc.WetSeason ? MortalityCause.WaterQuality : MortalityCause.Others, hc.WetSeason ? "Low DO after two cloudy days" : "Molting-related losses"),
                    (hc.Days - 30, 0.45m, hc.WetSeason && i == 1 ? MortalityCause.Disease : MortalityCause.WaterQuality, hc.WetSeason && i == 1 ? "Vibriosis" : "High ammonia late in the cycle"),
                };
                foreach (var (d, share, cause, note) in events)
                {
                    var log = Log(batch, Local(stocking.AddDays(d), 8, 30), LogType.Mortality);
                    var count = (int)Math.Round(counted * share);
                    _context.MortalityDetails.Add(new MortalityDetail
                    {
                        Id = log.Id, TenantId = _t, Count = count, Cause = cause, DiseaseName = cause == MortalityCause.Disease ? note : null, OtherCause = cause == MortalityCause.Others ? note : null,
                        Symptoms = cause == MortalityCause.Disease ? "Red discoloration, empty guts" : "Weak shrimp at the edges", IsHighMortality = share >= 0.45m && hc.WetSeason,
                    });
                    facts.Mortalities.Add(new MortalityFact { Date = stocking.AddDays(d), ObservedAtUtc = log.ObservedAtUtc, Count = count });
                    if (cause == MortalityCause.Disease && treatmentLot != null)
                    {
                        var t = Log(batch, Local(stocking.AddDays(d + 1), 9), LogType.ChemicalApplication);
                        _context.ChemicalApplicationDetails.Add(new ChemicalApplicationDetail
                        {
                            Id = t.Id, TenantId = _t, Reason = "Vibriosis", Dosage = 2m, DosageUnit = "g/kg feed", Method = "Mixed in feed for 5 days", EndDate = stocking.AddDays(d + 5), WithdrawalDays = 21,
                            PrescriptionRef = $"BFAR-VET-TEST-{stocking:yyMM}",
                        });
                        Move(treatmentLot, t.ObservedAtUtc, StockMovementType.Usage, -1.5m, batch.Id, sourceLogId: t.Id);
                    }
                }

                facts.CumulativeMortality = facts.Mortalities.Sum(m => m.Count);
                _context.SaveChanges();

                // ---- Harvests: a partial (two ponds) and the total; sold to the plant and the market, paid ----
                // The partial took 22% of the survivors; the total harvest takes the rest at the final ABW.
                var totalKg = Math.Round(pl * res.Survival * (partialKg > 0 ? 0.78m : 1m) * res.Abw / 1000m, 1);
                var harvests = new List<(int Doc, decimal Kg, HarvestType Type, decimal Abw)>();
                if (partialKg > 0)
                {
                    harvests.Add((partialDoc, partialKg, HarvestType.Partial, abwAt(partialDoc)));
                }

                harvests.Add((hc.Days, totalKg, HarvestType.Total, res.Abw));
                foreach (var (doc, kg, type, abw) in harvests)
                {
                    var day = stocking.AddDays(doc);
                    var key = (day.Year, pond.LotNumber.Value);
                    lotNo[key] = lotNo.GetValueOrDefault(key) + 1;
                    var harvest = new Harvest
                    {
                        TenantId = _t, CreatorUserId = _techId, BatchId = batch.Id, HarvestedAtUtc = Local(day, 3), HarvestType = type, TotalKg = kg,
                        LotCode = HarvestLotCoder.Format(day.Year, LotPlaces.GenSanArea, 24, 1, pond.LotNumber.Value, lotNo[key]),
                        AbwG = abw, AbwSampleWeightG = abw * 300m, AbwSamplePieces = 300, DeadAtHarvest = 30, UseHarvestAbwForBiomass = type == HarvestType.Total,
                        SmoothShell = rng.Next(6) != 0 ? true : null, IntactAppendages = true, NoNecrosis = true, CustomerId = _processor.Id, WeighedBy = WeighedBy.Farm,
                        Crates = CrateTally(kg),
                    };
                    harvest.Boxes = harvest.Crates.Count;
                    _context.Harvests.Add(harvest);
                    _context.SaveChanges();
                    facts.Harvests.Add(new HarvestFact { Date = day, HarvestedAtUtc = harvest.HarvestedAtUtc, IsFinal = type == HarvestType.Total, TotalKg = kg, AbwG = abw });

                    var notSold = Math.Round(kg * 0.004m, 1);
                    var marketKg = Math.Round((kg - notSold) * 0.3m, 1);
                    var plantKg = kg - notSold - marketKg;
                    var price = SaleLine.BaseGramsPrice(290m + (day.Year - 2024) * 8m, 12m, 10m, abw);
                    HistorySale(drNo, _processor, day, new SaleLine
                    {
                        TenantId = _t, HarvestId = harvest.Id, Kg = plantKg, CustomerAcceptedKg = Math.Round(plantKg * 0.985m, 1), PricePerKg = price, PriceMethod = PriceMethod.BaseGrams,
                        BasePricePerKg = 290m + (day.Year - 2024) * 8m, BaseGrams = 12m, StepPerG = 10m, PriceAbwG = abw, ReferencePricePerKg = price,
                    }, "Bank transfer", day.AddDays(6 + rng.Next(5)));
                    var count = Math.Round(1000m / Math.Max(abw, 1m), 0);
                    HistorySale(drNo, rng.Next(3) == 0 ? _manila : _market, day, new SaleLine
                    {
                        TenantId = _t, HarvestId = harvest.Id, Kg = marketKg, PricePerKg = MarketPrice(count), PriceMethod = PriceMethod.Fixed,
                    }, "Cash", day);
                    if (notSold > 0)
                    {
                        harvest.Disposals.Add(new HarvestDisposal { TenantId = _t, Reason = DisposalReason.StaffOrHomeUse, Kg = notSold, Note = "Staff share" });
                    }

                    _context.SaveChanges();
                }

                batch.Status = BatchStatus.Harvested;
                var closeDay = harvestDay.AddDays(8);
                var ind = IndicatorCalculator.Compute(facts, closeDay);
                batch.FinalAbwG = ind.FinalAbwG;
                batch.FinalFcr = ind.FinalFcr;
                batch.SurvivalRatePct = ind.SurvivalRatePct ?? 0m;
                batch.TotalHarvestKg = ind.TotalHarvestKg;
                batch.TotalFeedKg = ind.CumulativeFeedKg;
                batch.CultureDays = ind.CultureDays;
                batch.Status = BatchStatus.Closed;
                batch.ClosedAtUtc = Local(closeDay, 10);
                // Readings still out of range when the batch closed are closed with it, so they no longer show as alerts.
                var logIds = _context.ProductionLogs.Local.Where(l => l.BatchId == batch.Id).Select(l => l.Id).ToHashSet();
                foreach (var m in _context.WaterQualityMeasurements.Local.Where(m => logIds.Contains(m.LogId) && m.IsOutOfRange))
                {
                    m.ResolvedAtUtc ??= batch.ClosedAtUtc;
                    m.ResolvedByUserId ??= _ownerId;
                }

                batch.ClosedByUserId = _ownerId;
                _context.SaveChanges();
            }

            cycle.Status = CycleStatus.Closed;
            cycle.Outcome = CycleOutcome.Completed;
            cycle.ClosedAtUtc = Local(harvestDay.AddDays(10), 11);
            cycle.ClosedByUserId = _ownerId;

            // Stock left at the cycle's close is written off, so old lots do not linger.
            foreach (var lot in lots.Append(probioticLot).Append(limeLot).Append(chlorineLot).Concat(treatmentLot == null ? Array.Empty<InventoryLot>() : new[] { treatmentLot }))
            {
                var balance = _context.StockMovements.Local.Where(m => m.LotId == lot.Id).Sum(m => m.Quantity);
                if (balance > 0)
                {
                    Move(lot, Local(harvestDay.AddDays(10), 15), StockMovementType.Adjustment, -balance, null, reason: "Stock count at cycle close: remainder written off");
                }
            }

            _context.SaveChanges();
        }
    }

    /// <summary>A cycle's feed by day of culture: the total shared out along the growth curve over its own length.</summary>
    private static List<(int Doc, decimal Kg)> HistoryFeedSchedule(decimal totalKg, int days)
    {
        var sum = Enumerable.Range(1, days - 1).Sum(d => Math.Pow(d, 1.4));
        return Enumerable.Range(1, days - 1).Select(d => (d, Math.Max(0.5m, Math.Round(totalKg * (decimal)(Math.Pow(d, 1.4) / sum), 1)))).ToList();
    }

    private void HistorySale(Dictionary<int, int> numbers, Customer customer, DateOnly day, SaleLine line, string method, DateOnly paidOn)
    {
        numbers[day.Year] = numbers.GetValueOrDefault(day.Year) + 1;
        var credit = paidOn > day;
        var sale = new Sale
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, CustomerId = customer.Id, SaleDate = day, DispatchReceiptNo = $"DR-{day.Year}-{numbers[day.Year]:0000}",
            PaymentTerms = credit ? "Net 7 days" : "Cash on delivery", DueDate = credit ? day.AddDays(7) : null, Destination = customer.Address, Lines = new List<SaleLine> { line },
            Transporter = credit ? "Farm truck" : null, LoadedAtUtc = credit ? Local(day, 5) : null,
        };
        sale.Payments.Add(new SalePayment { TenantId = _t, CreatorUserId = _ownerId, PaidOn = paidOn, Amount = line.Amount, Method = method });
        _context.Sales.Add(sale);
    }
}
