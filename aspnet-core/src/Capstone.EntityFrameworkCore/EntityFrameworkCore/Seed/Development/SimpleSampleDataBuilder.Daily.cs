using Capstone.Harvests;
using Capstone.Inventory;
using Capstone.Ponds;
using Capstone.Production;
using Capstone.ReferenceData;
using System;
using System.Collections.Generic;
using System.Linq;

namespace Capstone.EntityFrameworkCore.Seed.Development;

/// <summary>
/// The daily records of one pond batch, written the way a technician fills the farm's logbook: four feedings a day
/// (grams in the first weeks, kilograms later) following the shrimp's growth, a 2-day mix at each feed code change, a
/// dawn DO and salinity reading every day, temperature and pH a few times a week, TAN, nitrite and alkalinity about
/// weekly, a growth sample every 7 to 10 days, dead shrimp counted when seen, probiotic, dolomite and "CW" (change
/// water). Every figure comes from one model of the batch (PL stocked, survival, ABW curve, FCR), so the harvest,
/// survival and FCR reconcile. Random noise uses a fixed seed per pond, day and kind of entry: every reseed gives the
/// same numbers, and logging one more day does not change the days before it.
/// </summary>
public partial class SimpleSampleDataBuilder
{
    /// <summary>One pond batch's plan: the model its records are generated from.</summary>
    private sealed class Grow
    {
        public Pond Pond;
        public PondBatch Batch;
        public long Pl;
        public DateOnly Stocking;

        /// <summary>The planned last day of culture (final or Emergency harvest): the end of the ABW and loss curves.</summary>
        public int EndDoc;

        /// <summary>The last day with records (the harvest day for a finished batch; yesterday for a running one).</summary>
        public int LastDoc;

        /// <summary>Harvested pieces ÷ PL stocked at <see cref="EndDoc"/>.</summary>
        public decimal Survival;
        public decimal FinalAbw;
        public decimal Fcr;
        public bool Wet;
        public int Salt;
        public int PartialDoc;
        public decimal PartialShare;
        public decimal PartialPieces;
        public int[] RainDocs = Array.Empty<int>();
        public int[] MoltDocs = Array.Empty<int>();

        /// <summary>Dawn DO below 4 ppm on these days (the morning feeding is skipped).</summary>
        public int[] LowDoDocs = Array.Empty<int>();
        public int AbwDropDoc;
        public bool SampleBeforeHarvest;

        /// <summary>A few days of high losses (DEC-49): first day, counts per day, cause and what was seen.</summary>
        public int ClusterDoc;
        public int[] ClusterCounts = Array.Empty<int>();
        public MortalityCause ClusterCause;
        public string ClusterDisease;
        public string ClusterSymptoms;
        public string ClusterResponse;

        public FeedStock[] Feed;
        public InventoryLot Probiotic;
        public InventoryLot Dolomite;
        public BatchFacts Facts;
        public long LoggedMortality;
        public decimal LastSampleAbw;
    }

    /// <summary>The lots of one feed code a cycle draws from, oldest first; a capped lot is used up before the next.</summary>
    private sealed class FeedStock
    {
        public List<(InventoryLot Lot, decimal? Cap)> Lots = new();
        public Dictionary<Guid, decimal> Used = new();

        public IEnumerable<(InventoryLot Lot, decimal Kg)> Take(decimal kg)
        {
            foreach (var (lot, cap) in Lots)
            {
                if (kg <= 0)
                {
                    yield break;
                }

                var used = Used.GetValueOrDefault(lot.Id);
                var room = cap.HasValue ? cap.Value - used : kg;
                if (room <= 0)
                {
                    continue;
                }

                var part = Math.Min(room, kg);
                Used[lot.Id] = used + part;
                kg -= part;
                yield return (lot, part);
            }
        }
    }

    // ---------------------------------------------------------------- the model

    /// <summary>P. vannamei ABW (g) by day of culture in an earthen pond: about 3 g at DOC 30, 9 g at DOC 55, 16 g at DOC 80.</summary>
    private static readonly (int Doc, decimal G)[] AbwCurve =
    {
        (0, 0.01m), (5, 0.03m), (10, 0.12m), (15, 0.35m), (20, 0.9m), (25, 1.8m), (30, 3.0m), (35, 4.2m), (40, 5.4m),
        (45, 6.6m), (50, 7.8m), (55, 9.0m), (60, 10.2m), (65, 11.4m), (70, 12.7m), (75, 14.0m), (80, 15.3m), (85, 16.6m), (90, 17.8m),
    };

    private static decimal CurveAt(int doc)
    {
        if (doc >= 90)
        {
            return 17.8m + (doc - 90) * 0.24m;
        }

        var i = AbwCurve.TakeWhile(p => p.Doc <= doc).Count() - 1;
        var (d0, g0) = AbwCurve[Math.Max(0, i)];
        var (d1, g1) = AbwCurve[Math.Min(AbwCurve.Length - 1, i + 1)];
        return d1 == d0 ? g0 : g0 + (g1 - g0) * (doc - d0) / (d1 - d0);
    }

    /// <summary>The batch's ABW on a day: the farm curve scaled so it reaches the plan's ABW on its last day.</summary>
    private static decimal ModelAbw(Grow g, int doc) => Math.Round(CurveAt(doc) * g.FinalAbw / CurveAt(g.EndDoc), 3);

    /// <summary>Share of the batch's total losses gone by a day: a third in the first 12 days after stocking, the rest evenly.</summary>
    private static decimal LostShare(Grow g, int doc)
    {
        var d = Math.Clamp(doc, 0, g.EndDoc);
        return Math.Min(d, 12) / 12m * 0.35m + (d <= 12 ? 0m : (d - 12m) / (g.EndDoc - 12m) * 0.65m);
    }

    private static decimal AliveBeforeHarvests(Grow g, int doc) => g.Pl - g.Pl * (1m - g.Survival) * LostShare(g, doc);

    /// <summary>Shrimp in the pond: what has not died or been taken out by the partial harvest.</summary>
    private static decimal ModelAlive(Grow g, int doc) => AliveBeforeHarvests(g, doc) - (g.PartialDoc > 0 && doc >= g.PartialDoc ? g.PartialPieces : 0m);

    /// <summary>Feed per day as a share of biomass, by ABW: 8% at 1 g down to 2.2% at 20 g.</summary>
    private static decimal FeedRate(decimal abw)
    {
        var points = new (decimal Abw, decimal Rate)[] { (1m, 0.08m), (3m, 0.06m), (5m, 0.045m), (10m, 0.032m), (15m, 0.026m), (20m, 0.022m) };
        if (abw <= points[0].Abw) return points[0].Rate;
        if (abw >= points[^1].Abw) return points[^1].Rate;
        var i = Array.FindLastIndex(points, p => p.Abw <= abw);
        var (a0, r0) = points[i];
        var (a1, r1) = points[i + 1];
        return r0 + (r1 - r0) * (abw - a0) / (a1 - a0);
    }

    /// <summary>The day's feed before scaling: the blind-feeding table for the first 20 days, then biomass × feed rate.</summary>
    private static decimal RawFeed(Grow g, int doc)
    {
        var blind = g.Pl / 100_000m * (1.6m + 0.42m * (doc - 1));
        var rated = ModelAlive(g, doc) * ModelAbw(g, doc) / 1000m * FeedRate(ModelAbw(g, doc));
        return doc <= 20 ? blind : doc <= 30 ? blind + (rated - blind) * (doc - 20) / 10m : rated;
    }

    /// <summary>The kg the plan harvests: the partial harvest plus everything left at the end.</summary>
    private static decimal ModelHarvestKg(Grow g) =>
        (g.PartialPieces * ModelAbw(g, g.PartialDoc) + ModelAlive(g, g.EndDoc) * g.FinalAbw) / 1000m;

    private static Random Rng(int salt, int doc, int kind) => new(unchecked(20_260_202 + salt * 1_000_003 + doc * 7_919 + kind * 104_729));

    private static decimal Noise(Random r, decimal sd)
    {
        // Box-Muller: normal noise, so values cluster near the middle the way real readings do.
        var u1 = 1.0 - r.NextDouble();
        var u2 = r.NextDouble();
        return (decimal)(Math.Sqrt(-2.0 * Math.Log(u1)) * Math.Cos(2.0 * Math.PI * u2)) * sd;
    }

    /// <summary>How the logbook writes an amount: to 10 g below 1 kg, to 0.1 kg below 5 kg, then to the half kilogram.</summary>
    private static decimal HandRound(decimal kg) =>
        kg < 1m ? Math.Max(0.05m, Math.Round(kg * 100m) / 100m) : kg < 5m ? Math.Round(kg, 1) : Math.Round(kg * 2m) / 2m;

    // ---------------------------------------------------------------- the feed codes

    /// <summary>
    /// The partner farm's feeds by day of culture (DEC-61, C-06): fry mash for the first three days, then Uni-President
    /// Nu Ri N310 from DOC 4, N311 from 8, N312 from 15, N313 from 21, N314 from 41 and N315 from 61. N310 to N312 come in
    /// 10 kg sacks, N313 to N315 in 20 kg sacks. Prices are placeholders (PHP per kg; the sack price ÷ its kg): to confirm
    /// with the farm's dealer.
    /// </summary>
    private static readonly (string Brand, string Product, string Type, decimal Pack, int FromDoc, string Code, decimal CostPerKg, string PackLabel)[] FeedCodes =
    {
        ("Uni-President", "Fry mash", "Fry mash", 1m, 1, "FM", 185m, "pack"),
        ("Uni-President", "Nu Ri N310", "Starter", 10m, 4, "N310", 135m, "sack"),
        ("Uni-President", "Nu Ri N311", "Starter", 10m, 8, "N311", 132m, "sack"),
        ("Uni-President", "Nu Ri N312", "Grower", 10m, 15, "N312", 128m, "sack"),
        ("Uni-President", "Nu Ri N313", "Grower", 20m, 21, "N313", 115m, "sack"),
        ("Uni-President", "Nu Ri N314", "Finisher", 20m, 41, "N314", 110m, "sack"),
        ("Uni-President", "Nu Ri N315", "Finisher", 20m, 61, "N315", 108m, "sack"),
    };

    /// <summary>Days at the start of each new code when it is mixed half and half with the previous code, as the farm does.</summary>
    private const int MixDays = 2;

    private static int Stage(int doc)
    {
        var s = 0;
        while (s + 1 < FeedCodes.Length && FeedCodes[s + 1].FromDoc <= doc) s++;
        return s;
    }

    private static List<(int Stage, decimal Kg)> Split(int doc, decimal kg)
    {
        var s = Stage(doc);
        if (s == 0 || doc >= FeedCodes[s].FromDoc + MixDays)
        {
            return new List<(int, decimal)> { (s, kg) };
        }

        var half = Math.Round(kg / 2m, 3);
        return new List<(int, decimal)> { (s - 1, half), (s, kg - half) };
    }

    private static decimal Packs(decimal kg, decimal pack) => Math.Ceiling(kg / pack) * pack;

    /// <summary>The partner farm's feeding times (DEC-61): 6 AM, 10 AM, 2 PM and 6 PM.</summary>
    private static readonly int[] FeedingHours = { 6, 10, 14, 18 };

    /// <summary>The usual share of the day's feed at each feeding: a little less at 2 PM, more at 6 PM.</summary>
    private static readonly decimal[] FeedingShares = { 0.24m, 0.24m, 0.22m, 0.30m };

    // ---------------------------------------------------------------- the daily records

    /// <summary>Writes the batch's daily records from DOC 1 to its last logged day (and pre-stocking water the day before).</summary>
    private void LogDays(Grow g)
    {
        var area = g.Pond.AreaM2;
        g.PartialPieces = g.PartialDoc > 0 ? Math.Round(g.PartialShare * AliveBeforeHarvests(g, g.PartialDoc), 0) : 0m;
        g.Facts = new BatchFacts { PlCountStocked = g.Pl, PondAreaM2 = area, StockingDate = g.Stocking, InitialSurvivalEstimatePct = g.Batch.InitialSurvivalEstimatePct };

        // Feed for the whole plan is FCR × harvest; each day's share follows the growth model.
        var feedDays = Enumerable.Range(1, g.EndDoc - 1).ToList();
        var scale = g.Fcr * ModelHarvestKg(g) / feedDays.Sum(d => RawFeed(g, d));

        Readings(g.Batch, Local(g.Stocking.AddDays(-1), 16), LogType.PreStockingWaterQuality, "Water conditioned; ready for stocking.",
            (ParameterCodes.DO, 6.2m), (ParameterCodes.Salinity, g.Wet ? 20m : 24m), (ParameterCodes.Temperature, g.Wet ? 28.4m : 28.9m), (ParameterCodes.PH, 8.1m));

        var salinity = g.Wet ? 20m : 23m;
        var lastSampleDoc = 0;
        var nextSample = 10 + g.Salt % 3;
        var lastEstimate = 100m;
        var nextProbiotic = 3 + g.Salt % 3;
        var nextDolomite = 20 + g.Salt % 4;
        var nextCw = 21 + g.Salt % 3;
        var feedTo = Math.Min(g.LastDoc, g.EndDoc - 1);

        for (var doc = 1; doc <= g.LastDoc; doc++)
        {
            var day = g.Stocking.AddDays(doc);
            var harvestDay = doc == g.EndDoc;

            // ---- Feeding: four times a day ----
            if (doc <= feedTo)
            {
                FeedDay(g, doc, day, RawFeed(g, doc) * scale);
            }

            // ---- Water: dawn DO and salinity every day; temperature and pH a few times a week; TAN, NO2, ALK weekly ----
            var r = Rng(g.Salt, doc, 2);
            var growth = (decimal)doc / g.EndDoc;
            var rain = g.RainDocs.Contains(doc);
            var lowDo = g.LowDoDocs.Contains(doc);
            salinity += Noise(r, 0.35m) + ((g.Wet ? 20m : 23m) - salinity) * 0.12m - (rain ? 3.6m : 0m);
            salinity = Math.Clamp(salinity, 12m, 26m);
            var dawnDo = lowDo ? Math.Round(3.4m + (decimal)r.NextDouble() * 0.5m, 1) : Math.Clamp(Math.Round(5.7m - 0.7m * growth + Noise(r, 0.32m), 1), 4.4m, 6.8m);
            var readings = new List<(string, decimal)> { (ParameterCodes.DO, dawnDo), (ParameterCodes.Salinity, Math.Round(salinity, 0)) };
            if (r.NextDouble() < 0.3 || rain || lowDo)
            {
                // A hot spell late in the dry-season cycle pushes the afternoon temperature over 30 °C once.
                var hot = !g.Wet && doc == g.EndDoc - 12;
                readings.Add((ParameterCodes.Temperature, hot ? 30.6m : Math.Round((g.Wet ? 28.0m : 28.6m) + Noise(r, 0.55m), 1)));
                readings.Add((ParameterCodes.PH, Math.Clamp(Math.Round(7.95m + Noise(r, 0.15m), 1), 7.6m, 8.4m)));
            }

            if ((doc + g.Salt) % 7 == 0)
            {
                // Late in the cycle one weekly test finds TAN above 1 ppm; a CW brings it down.
                var highTan = doc == g.EndDoc - 15 && g.Salt % 2 == 0;
                readings.Add((ParameterCodes.Tan, highTan ? 1.2m : Math.Round(0.12m + 0.55m * growth + (decimal)r.NextDouble() * 0.15m, 2)));
                readings.Add((ParameterCodes.Nitrite, Math.Round(0.04m + 0.25m * growth + (decimal)r.NextDouble() * 0.06m, 2)));
                readings.Add((ParameterCodes.Alkalinity, Math.Round(150m - 25m * growth + Noise(r, 8m), 0)));
            }

            var note = lowDo ? "Low DO at dawn after a cloudy, windless night; spare paddlewheel turned on."
                : rain ? "Heavy rain overnight; salinity down." : null;
            var water = Readings(g.Batch, Local(day, 5, 20 + r.Next(0, 26)), LogType.WaterQuality, note, readings.ToArray());
            if (lowDo)
            {
                ActionTaken(water, Local(day, 5, 50), "Spare paddlewheel on until 9 AM; first feeding skipped.");
            }
            else if (rain && salinity < 15m)
            {
                ActionTaken(water, Local(day, 7), "Drained the fresh surface water at the monk and let in seawater at high tide.");
            }

            // ---- Growth sample every 7 to 10 days; one sample before the harvest ----
            var sampleNow = doc == nextSample || doc == g.AbwDropDoc || (g.AbwDropDoc > 0 && doc == g.AbwDropDoc + 3) || (g.SampleBeforeHarvest && doc == g.LastDoc - 1 && doc - lastSampleDoc >= 3);
            if (sampleNow && !harvestDay && doc < g.EndDoc)
            {
                lastSampleDoc = doc;
                nextSample = doc + 7 + Rng(g.Salt, doc, 3).Next(0, 4);
                var rs = Rng(g.Salt, doc, 4);
                var abw = doc == g.AbwDropDoc ? Math.Round(g.LastSampleAbw * 0.74m, 2) : Math.Round(ModelAbw(g, doc) * (1m + Noise(rs, 0.025m)), 2);
                var log = Log(g.Batch, Local(day, 8, 10 + rs.Next(0, 40)), LogType.GrowthSampling,
                    doc == g.AbwDropDoc ? "Cast net thrown near the inlet; many small shrimp in the catch. Resample in three days."
                    : g.AbwDropDoc > 0 && doc == g.AbwDropDoc + 3 ? "Resampled across the pond with the cast net." : null);
                // From DOC 42 the ABW is written straight in, as the farm's logbook does (DEC-97); before that, a 100-piece sample.
                var typed = doc >= 42;
                var weight = typed ? (decimal?)null : Math.Round(abw * 100m, 1);
                var abwG = typed ? abw : IndicatorCalculator.Abw(weight.Value, 100);
                // From DOC 40 the technician also estimates survival from the cast net and feeding trays; it only falls (DEC-53).
                decimal? estimate = null;
                if (doc >= 40)
                {
                    lastEstimate = Math.Min(lastEstimate, Math.Floor(ModelAlive(g, doc) / g.Pl * 100m));
                    estimate = lastEstimate;
                }

                _context.GrowthSamplingDetails.Add(new GrowthSamplingDetail
                {
                    Id = log.Id, TenantId = _t, SampleCount = typed ? null : 100, TotalSampleWeightG = weight, AbwG = abwG, EstimatedSurvivalPct = estimate,
                });
                g.Facts.GrowthSamples.Add(new GrowthSampleFact { LogId = log.Id, Date = day, ObservedAtUtc = log.ObservedAtUtc, AbwG = abwG, EstimatedSurvivalPct = estimate });
                if (doc == g.AbwDropDoc && g.LastSampleAbw > 0)
                {
                    // DEC-188: the ABW drop check flags the entry until someone confirms or corrects it.
                    _context.EntryFlags.Add(new EntryFlag
                    {
                        Id = Guid.NewGuid(), TenantId = _t, Record = EntryFlagRecord.Log, RecordId = log.Id, BatchId = g.Batch.Id, EntryDate = day, EntryLabel = "growth sampling",
                        Kind = "Growth", FlaggedAtUtc = log.ObservedAtUtc, FlaggedByUserId = log.CreatorUserId,
                        Message = $"ABW {abwG:0.##} g is more than 20% below the previous sample ({g.LastSampleAbw:0.##} g). Check the sample.",
                    });
                }

                g.LastSampleAbw = abwG;
            }

            // ---- Dead shrimp counted when seen; a cluster of high losses ----
            var clusterDay = g.ClusterDoc > 0 && doc >= g.ClusterDoc && doc < g.ClusterDoc + g.ClusterCounts.Length;
            var rm = Rng(g.Salt, doc, 5);
            if (clusterDay)
            {
                var count = g.ClusterCounts[doc - g.ClusterDoc];
                // High when above 1% of the shrimp in the pond (FarmThresholds.DailyMortalityPct), as the log form judges it.
                var high = count > ModelAlive(g, doc) * 0.01m;
                Mortality(g, day, 6, count, g.ClusterCause, g.ClusterDisease, g.ClusterCause == MortalityCause.Others ? g.ClusterDisease : null, g.ClusterSymptoms,
                    g.ClusterResponse, high);
            }
            else if (!harvestDay && rm.NextDouble() < (doc <= 12 ? 0.75 : 0.4))
            {
                var count = doc <= 10 ? rm.Next(60, 240) : rm.Next(4, 30 + doc / 3);
                Mortality(g, day, 6 + rm.Next(0, 2), count, MortalityCause.Others, null, doc <= 10 ? "Stocking stress" : "Weak and soft-shelled shrimp after molting",
                    doc <= 10 ? "Dead PL along the dike and in the feeding trays" : "Dead shrimp at the dike and in the feeding trays", null, false);
            }

            // ---- Probiotic about every 10 days, dolomite weekly from DOC 20, CW every 3 or 4 days from DOC 21 ----
            if (doc == nextProbiotic && !harvestDay && g.Probiotic != null)
            {
                nextProbiotic = doc + 9 + Rng(g.Salt, doc, 6).Next(0, 3);
                var kg = Math.Max(0.5m, Math.Round(area / 1000m * 0.5m * 2m) / 2m);
                Apply(g, g.Probiotic, Local(day, 9, 30), kg, "Water and gut probiotic", Math.Round(kg * 10000m / area, 1), "kg/ha", "Activated overnight with molasses, broadcast");
            }

            if (doc == nextDolomite && !harvestDay && g.Dolomite != null)
            {
                nextDolomite = doc + 7;
                var kg = Math.Max(10m, Math.Round(area / 1000m * 15m / 5m) * 5m);
                Apply(g, g.Dolomite, Local(day, 9), kg, "Keep alkalinity up", Math.Round(kg * 10000m / area, 0), "kg/ha", "Broadcast along the dikes after CW");
            }

            if (doc == nextCw && doc < g.EndDoc)
            {
                nextCw = doc + 3 + Rng(g.Salt, doc, 7).Next(0, 2);
                var pct = doc < 40 ? 10 : doc < 60 ? 15 : 20;
                var log = Log(g.Batch, Local(day, 7), LogType.PondActivity, $"CW about {pct}% (change water) at high tide");
                _context.PostProductionDetails.Add(new PostProductionDetail { Id = log.Id, TenantId = _t, ActivityType = PostProductionActivity.WaterExchange });
            }
        }

        g.Facts.CumulativeMortality = g.LoggedMortality;
    }

    /// <summary>One day's four feedings, split from the day's feed with the farm's usual shares and the day's events.</summary>
    private void FeedDay(Grow g, int doc, DateOnly day, decimal planned)
    {
        var r = Rng(g.Salt, doc, 1);
        var dayKg = planned * (1m + Noise(r, 0.05m));
        string reduced = null;
        if (g.MoltDocs.Contains(doc))
        {
            dayKg *= 0.7m;
            reduced = "Molting seen; feed reduced about 30%.";
        }

        var clusterDay = g.ClusterDoc > 0 && doc >= g.ClusterDoc && doc < g.ClusterDoc + g.ClusterCounts.Length;
        if (clusterDay)
        {
            dayKg *= 0.5m;
            reduced = "Feed cut by half while losses are high.";
        }

        for (var n = 1; n <= FeedingHours.Length; n++)
        {
            string notFed = null;
            if (n == 1 && g.LowDoDocs.Contains(doc)) notFed = "Low DO at dawn; first feeding skipped.";
            else if (n >= 3 && g.RainDocs.Contains(doc)) notFed = "Heavy rain and strong wind; afternoon feeding skipped.";
            else if (n <= 2 && doc == g.PartialDoc) notFed = "Partial harvest this morning; feeding resumed at 2 PM.";
            else if (n >= 3 && doc == g.EndDoc - 1) notFed = "Feed stopped ahead of tomorrow's harvest.";

            if (notFed != null)
            {
                _context.FeedingSessions.Add(new FeedingSession
                {
                    Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _techId, BatchId = g.Batch.Id, FeedDate = day, Session = n,
                    Status = FeedingStatus.NotFed, Notes = notFed, ClientRequestId = Guid.NewGuid(),
                });
                continue;
            }

            var kg = HandRound(dayKg * FeedingShares[n - 1] * (1m + Noise(r, 0.03m)));
            var hour = FeedingHours[n - 1];
            var session = new FeedingSession
            {
                Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _techId, BatchId = g.Batch.Id, FeedDate = day, Session = n, Status = FeedingStatus.Fed,
                FedAtTime = $"{hour:00}:{(r.Next(0, 4) == 0 ? r.Next(5, 25) : 0):00}", ClientRequestId = Guid.NewGuid(), Notes = n == 1 ? reduced : null,
            };
            _context.FeedingSessions.Add(session);
            foreach (var (stage, part) in Split(doc, kg))
            {
                foreach (var (lot, take) in g.Feed[stage].Take(part))
                {
                    Move(lot, Local(day, hour), StockMovementType.Usage, -take, g.Batch.Id, session.Id);
                }

                g.Facts.CumulativeFeedKg += part;
            }

            g.Facts.Feeds.Add(new FeedFact { Date = day, Kg = kg });
        }
    }

    private void Mortality(Grow g, DateOnly day, int hour, int count, MortalityCause cause, string disease, string otherCause, string symptoms, string response, bool high)
    {
        var log = Log(g.Batch, Local(day, hour, 30), LogType.Mortality);
        _context.MortalityDetails.Add(new MortalityDetail
        {
            Id = log.Id, TenantId = _t, Count = count, Cause = cause, DiseaseName = cause == MortalityCause.Disease ? disease : null,
            OtherCause = cause == MortalityCause.Others ? otherCause ?? "Normal losses" : null, Symptoms = symptoms, ResponseAction = response, IsHighMortality = high,
        });
        g.Facts.Mortalities.Add(new MortalityFact { Date = day, ObservedAtUtc = log.ObservedAtUtc, Count = count });
        g.LoggedMortality += count;
    }

    private ProductionLog Apply(Grow g, InventoryLot lot, DateTime at, decimal qty, string reason, decimal dosage, string unit, string method, int? withdrawalDays = null)
    {
        var log = Log(g.Batch, at, LogType.ChemicalApplication);
        _context.ChemicalApplicationDetails.Add(new ChemicalApplicationDetail
        {
            Id = log.Id, TenantId = _t, Reason = reason, Dosage = dosage, DosageUnit = unit, Method = method, WithdrawalDays = withdrawalDays,
        });
        Move(lot, at, StockMovementType.Usage, -qty, g.Batch.Id, sourceLogId: log.Id);
        return log;
    }

    // ---------------------------------------------------------------- shared helpers

    private static DateTime Local(DateOnly d, int hour, int min = 0) =>
        DateTime.SpecifyKind(d.ToDateTime(new TimeOnly(hour, min)).AddHours(-8), DateTimeKind.Utc);

    private ProductionLog Log(PondBatch batch, DateTime at, LogType type, string notes = null)
    {
        var log = new ProductionLog { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _techId, BatchId = batch.Id, PondId = batch.PondId, LogType = type, ObservedAtUtc = at, Notes = notes, ClientRequestId = Guid.NewGuid() };
        _context.ProductionLogs.Add(log);
        return log;
    }

    private ProductionLog Readings(PondBatch batch, DateTime at, LogType type, string notes, params (string Code, decimal Value)[] readings)
    {
        var log = Log(batch, at, type, notes);
        foreach (var (code, value) in readings)
        {
            var p = _parameters[code];
            _context.WaterQualityMeasurements.Add(new WaterQualityMeasurement { Id = Guid.NewGuid(), TenantId = _t, LogId = log.Id, ParameterCode = code, Value = value, UnitCode = p.UnitCode, IsOutOfRange = p.IsOutOfOptimalRange(value), Side = p.SideOf(value) });
        }

        return log;
    }

    /// <summary>The technician's "Action taken" note on the out-of-range readings of an entry; it does not resolve them (DEC-150).</summary>
    private void ActionTaken(ProductionLog log, DateTime at, string note)
    {
        foreach (var m in _context.WaterQualityMeasurements.Local.Where(m => m.LogId == log.Id && m.IsOutOfRange))
        {
            (m.ActionTakenAtUtc, m.ActionTakenByUserId, m.ActionNote) = (at, _techId, note);
        }
    }

    private InventoryLot NewLot(InventoryItem item, string lotNumber, decimal unitCost, DateOnly date, string supplier, int shelfDays = 180)
    {
        var lot = new InventoryLot { TenantId = _t, CreatorUserId = _ownerId, ItemId = item.Id, LotNumber = lotNumber, ReceivedDate = date, ExpiryDate = date.AddDays(shelfDays), Supplier = supplier, UnitCost = unitCost };
        _context.InventoryLots.Add(lot);
        _context.SaveChanges();
        return lot;
    }

    private void Receipt(InventoryLot lot, decimal qty) =>
        Move(lot, Local(lot.ReceivedDate, 9), StockMovementType.Receipt, qty, null, reason: "Delivered with the dealer's receipt");

    private void Move(InventoryLot lot, DateTime at, StockMovementType type, decimal qty, Guid? batchId, Guid? sessionId = null, Guid? sourceLogId = null, string reason = null) =>
        _context.StockMovements.Add(new StockMovement
        {
            TenantId = _t, CreatorUserId = type == StockMovementType.Usage ? _techId : _ownerId, LotId = lot.Id, MovementDateUtc = at, Type = type, Quantity = qty, UnitCost = lot.UnitCost,
            BatchId = batchId, FeedingSessionId = sessionId, SourceLogId = sourceLogId, Reason = reason,
        });

    private decimal Balance(InventoryLot lot) => _context.StockMovements.Local.Where(m => m.LotId == lot.Id).Sum(m => m.Quantity);

    /// <summary>
    /// 20 kg banyeras filled by hand (19 to 22 kg each, the last one with the rest), numbered in weighing order. Weighed
    /// with the crate on the farm's scale, so each crate keeps its gross weight and the crate's tare (DEC-80, DEC-181).
    /// </summary>
    private List<HarvestCrate> CrateTally(decimal totalKg, Random r, ContainerType container, int firstNo = 1)
    {
        var crates = new List<HarvestCrate>();
        var left = totalKg;
        while (left > 0)
        {
            var kg = left > 24m ? Math.Round(19m + (decimal)r.NextDouble() * 3m, 1) : left;
            crates.Add(new HarvestCrate
            {
                TenantId = _t, CrateNo = firstNo + crates.Count, Kg = kg, GrossKg = container.TareKg.HasValue ? kg + container.TareKg : null, TareKg = container.TareKg,
                ContainerTypeId = container.Id, ContainerName = container.Name,
            });
            left -= kg;
        }

        return crates;
    }

    /// <summary>
    /// Resolves each out-of-range reading with the first later in-range reading of the same batch and parameter, as
    /// <c>WaterQualityAlertLifecycle</c> does when an entry is saved (DEC-150). Readings already closed with their batch stay closed.
    /// </summary>
    private void ResolveWaterAlerts()
    {
        _context.SaveChanges();
        var logs = _context.ProductionLogs.Local.Where(l => l.TenantId == _t && !l.IsDeleted).ToDictionary(l => l.Id);
        var readings = _context.WaterQualityMeasurements.Local.Where(m => logs.ContainsKey(m.LogId))
            .Select(m => (Measurement: m, Log: logs[m.LogId])).ToList();
        var inRange = readings.Where(r => !r.Measurement.IsOutOfRange)
            .ToLookup(r => (r.Log.BatchId, r.Measurement.ParameterCode), r => r.Log);
        foreach (var (measurement, log) in readings.Where(r => r.Measurement.IsOutOfRange))
        {
            var followUp = inRange[(log.BatchId, measurement.ParameterCode)]
                .Where(l => l.ObservedAtUtc > log.ObservedAtUtc).OrderBy(l => l.ObservedAtUtc).FirstOrDefault();
            if (followUp == null)
            {
                continue;
            }

            measurement.ResolvedAtUtc = followUp.ObservedAtUtc;
            measurement.ResolutionLogId = followUp.Id;
            measurement.ResolvedByUserId = followUp.CreatorUserId;
        }

        _context.SaveChanges();
    }
}
