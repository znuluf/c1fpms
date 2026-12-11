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
/// (grams in the first weeks, kilograms later) following the shrimp's growth, a 2-day mix at each feed code change,
/// tray leftover readings per feeding once pelleted feed starts on trays (DEC-184, DEC-197, DEC-217), an occasional
/// extra 5th night feeding when trays come back empty early (DEC-206), a dawn DO and salinity reading every day,
/// temperature and pH a few times a week, TAN, nitrite and alkalinity weekly, a growth sample every 7 to 10 days, dead
/// shrimp counted when seen, probiotic, dolomite/mineral and "CW" (change water). Every figure comes from one model of
/// the batch (PL stocked, survival, ABW curve, FCR), so harvests, survival and FCR reconcile. Random noise uses a fixed
/// seed per pond, day and kind of entry: every reseed gives the same numbers, and logging one more day does not change
/// the days before it.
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

        /// <summary>The planned last day of culture (final or pond-emptying Emergency harvest): the end of the ABW and loss curves.</summary>
        public int EndDoc;

        /// <summary>The last day with records (the harvest day for a finished batch; yesterday for a running one).</summary>
        public int LastDoc;

        /// <summary>Harvested pieces ÷ PL stocked at <see cref="EndDoc"/>.</summary>
        public decimal Survival;
        public decimal FinalAbw;
        public decimal Fcr;
        public bool Wet;
        public int Salt;

        /// <summary>Mid-culture harvests (partials or partial emergencies): (DOC, share of alive population taken).</summary>
        public (int Doc, decimal Share)[] MidHarvests = Array.Empty<(int Doc, decimal Share)>();
        public (int Doc, decimal Pieces)[] MidPieces = Array.Empty<(int Doc, decimal Pieces)>();

        public int[] RainDocs = Array.Empty<int>();
        public int[] MoltDocs = Array.Empty<int>();

        /// <summary>Dawn DO below 4 ppm on these days (the morning feeding is skipped).</summary>
        public int[] LowDoDocs = Array.Empty<int>();

        /// <summary>Days with an extra 5th night feeding when trays cleared inside an hour (DEC-206).</summary>
        public int[] ExtraFeedDocs = Array.Empty<int>();

        /// <summary>Day with an afternoon feeding not entered yet ("Catch up on entry", DEC-50).</summary>
        public int MissingFeedDoc;

        /// <summary>Day with a fed session whose tray check was forgotten when TrayCheckEveryFeeding is on (DEC-197).</summary>
        public int MissingTrayDoc;

        /// <summary>How many feeding trays the pond checks per feeding (4 on earthen ponds from DOC 15, 2 on concrete tanks from DOC 1).</summary>
        public int TrayCount = 4;
        public int TrayStartDoc = 15;

        public int AbwDropDoc;
        public int ConfirmedFlagDoc;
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
        public string MineralPurpose = "Keep alkalinity up";
        public string MineralMethod = "Broadcast along the dikes after CW";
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

    /// <summary>
    /// P. vannamei ABW (g) by day of culture in an intensive earthen pond (DEC-210): about 3.8 g at DOC 30, 10.6 g at
    /// DOC 50, 18.1 g at DOC 70 (sellable threshold) and 20.9 g at DOC 80.
    /// </summary>
    private static readonly (int Doc, decimal G)[] AbwCurve =
    {
        (0, 0.01m), (5, 0.04m), (10, 0.16m), (15, 0.50m), (20, 1.2m), (25, 2.4m), (30, 3.8m), (35, 5.4m), (40, 7.0m),
        (45, 8.8m), (50, 10.6m), (55, 12.5m), (60, 14.4m), (65, 16.3m), (70, 18.1m), (75, 19.6m), (80, 20.9m), (85, 22.0m), (90, 23.0m),
    };

    private static decimal CurveAt(int doc)
    {
        if (doc >= 90)
        {
            return 23.0m + (doc - 90) * 0.22m;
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

    private static void ComputeMidPieces(Grow g)
    {
        if (g.MidHarvests.Length == 0)
        {
            g.MidPieces = Array.Empty<(int Doc, decimal Pieces)>();
            return;
        }

        var list = new List<(int Doc, decimal Pieces)>();
        var taken = 0m;
        foreach (var (doc, share) in g.MidHarvests.OrderBy(m => m.Doc))
        {
            var aliveNow = Math.Max(0m, AliveBeforeHarvests(g, doc) - taken);
            var pieces = Math.Round(aliveNow * share, 0);
            list.Add((doc, pieces));
            taken += pieces;
        }

        g.MidPieces = list.ToArray();
    }

    /// <summary>Shrimp in the pond: what has not died or been taken out by mid-culture harvests.</summary>
    private static decimal ModelAlive(Grow g, int doc) =>
        AliveBeforeHarvests(g, doc) - g.MidPieces.Where(m => doc >= m.Doc).Sum(m => m.Pieces);

    private static decimal MidPiecesOn(Grow g, int doc) =>
        g.MidPieces.FirstOrDefault(m => m.Doc == doc).Pieces;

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

    /// <summary>The kg the plan harvests: every mid-culture harvest plus everything left at the end.</summary>
    private static decimal ModelHarvestKg(Grow g) =>
        (g.MidPieces.Sum(m => m.Pieces * ModelAbw(g, m.Doc)) + ModelAlive(g, g.EndDoc) * g.FinalAbw) / 1000m;

    private static Random Rng(int salt, int doc, int kind) => new(unchecked(20_260_202 + salt * 1_000_003 + doc * 7_919 + kind * 104_729));

    private static decimal Noise(Random r, decimal sd)
    {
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
    /// 10 kg sacks, N313 to N315 in 20 kg sacks.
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

    /// <summary>Writes the batch's daily records from DOC 0 to its last logged day (and pre-stocking water the day before).</summary>
    private void LogDays(Grow g)
    {
        var prevDetect = _context.ChangeTracker.AutoDetectChangesEnabled;
        _context.ChangeTracker.AutoDetectChangesEnabled = false;
        try
        {
            LogDaysCore(g);
        }
        finally
        {
            _context.ChangeTracker.AutoDetectChangesEnabled = prevDetect;
        }
    }

    private void LogDaysCore(Grow g)
    {
        var area = g.Pond.AreaM2;
        ComputeMidPieces(g);
        g.Facts = new BatchFacts { PlCountStocked = g.Pl, PondAreaM2 = area, StockingDate = g.Stocking, InitialSurvivalEstimatePct = g.Batch.InitialSurvivalEstimatePct };

        // Feed for the whole plan is FCR × harvest; each day's share follows the growth model.
        var feedDays = Enumerable.Range(1, g.EndDoc - 1).ToList();
        var scale = g.Fcr * ModelHarvestKg(g) / feedDays.Sum(d => RawFeed(g, d));

        Readings(g.Batch, Local(g.Stocking.AddDays(-1), 16), LogType.PreStockingWaterQuality, "Water conditioned; ready for stocking.",
            (ParameterCodes.DO, 6.2m), (ParameterCodes.Salinity, g.Wet ? 20m : 24m), (ParameterCodes.Temperature, g.Wet ? 28.4m : 28.9m), (ParameterCodes.PH, 8.1m));

        // Stocking morning check (DOC 0) so the daily DO and salinity schedule is satisfied from stocking day onward.
        Readings(g.Batch, Local(g.Stocking, 6, 20), LogType.WaterQuality, "Checked ahead of fry acclimation.",
            (ParameterCodes.DO, 6.0m), (ParameterCodes.Salinity, g.Wet ? 20m : 23m), (ParameterCodes.Temperature, g.Wet ? 28.2m : 28.7m), (ParameterCodes.PH, 8.0m));

        var salinity = g.Wet ? 20m : 23m;
        var lastSampleDoc = 0;
        var nextSample = 10 + g.Salt % 3;
        var lastEstimate = 100m;
        var nextProbiotic = 3 + g.Salt % 3;
        var nextDolomite = 20 + g.Salt % 4;
        var nextCw = 21 + g.Salt % 3;
        var feedTo = Math.Min(g.LastDoc, g.EndDoc - 1);
        var midHarvestDocs = g.MidHarvests.Select(m => m.Doc).ToHashSet();

        for (var doc = 1; doc <= g.LastDoc; doc++)
        {
            var day = g.Stocking.AddDays(doc);
            var harvestDay = doc == g.EndDoc;

            // ---- Feeding: four times a day (plus extra 5th feeding when configured) ----
            if (doc <= feedTo)
            {
                FeedDay(g, doc, day, RawFeed(g, doc) * scale, midHarvestDocs.Contains(doc));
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
            if (r.NextDouble() < 0.35 || rain || lowDo)
            {
                var hot = !g.Wet && doc == g.EndDoc - 12;
                var amPh = Math.Clamp(Math.Round(7.85m + Noise(r, 0.12m), 1), 7.6m, 8.3m);
                readings.Add((ParameterCodes.Temperature, hot ? 30.6m : Math.Round((g.Wet ? 28.0m : 28.6m) + Noise(r, 0.55m), 1)));
                readings.Add((ParameterCodes.PH, amPh));

                // Afternoon DO and pH reading a couple of times a week so the Cycle report's pH swing chart has data (DEC-200).
                // Not on a last logged day left with an open low-DO alert: an in-range afternoon DO would resolve it (DEC-150).
                var openAlertDay = lowDo && doc == g.LastDoc;
                if (doc % 5 == 0 && !harvestDay && !openAlertDay)
                {
                    var pmPh = Math.Clamp(Math.Round(amPh + 0.35m + (decimal)r.NextDouble() * 0.25m, 1), 7.9m, 8.6m);
                    Readings(g.Batch, Local(day, 15, 10), LogType.WaterQuality, null,
                        (ParameterCodes.DO, Math.Round(6.8m + (decimal)r.NextDouble() * 1.2m, 1)), (ParameterCodes.PH, pmPh));
                }
            }

            // Measured on day 3 of every 7-day DOC window (DOC 3, 10, 17, 24…) so scheduled weekly water tests are always met.
            if (doc % 7 == 3)
            {
                var highTan = doc == g.EndDoc - 15 && g.Salt % 2 == 0;
                readings.Add((ParameterCodes.Tan, highTan ? 1.2m : Math.Round(0.12m + 0.55m * growth + (decimal)r.NextDouble() * 0.15m, 2)));
                readings.Add((ParameterCodes.Nitrite, Math.Round(0.04m + 0.25m * growth + (decimal)r.NextDouble() * 0.06m, 2)));
                readings.Add((ParameterCodes.Alkalinity, Math.Round(150m - 25m * growth + Noise(r, 8m), 0)));
            }

            var note = lowDo ? "Low DO at dawn after a cloudy, windless night; spare paddlewheel turned on."
                : rain ? "Heavy rain overnight; salinity down." : null;
            var water = Readings(g.Batch, Local(day, 5, 20 + r.Next(0, 26)), LogType.WaterQuality, note, readings.ToArray());
            // Leave low DO on the last logged day without an action note when it represents a brand-new Open alert.
            if (lowDo && doc < g.LastDoc)
            {
                ActionTaken(water, Local(day, 5, 50), "Spare paddlewheel on until 9 AM; first feeding skipped.");
            }
            else if (rain && salinity < 15m)
            {
                ActionTaken(water, Local(day, 7), "Drained the fresh surface water at the monk and let in seawater at high tide.");
            }

            // ---- Growth sample every 7 to 10 days; one sample before the harvest ----
            var sampleNow = doc == nextSample || doc == g.AbwDropDoc || (g.AbwDropDoc > 0 && doc == g.AbwDropDoc + 3)
                            || (g.SampleBeforeHarvest && doc == g.LastDoc && doc - lastSampleDoc >= 3);
            if (sampleNow && !harvestDay && doc < g.EndDoc)
            {
                lastSampleDoc = doc;
                nextSample = doc + 7 + Rng(g.Salt, doc, 3).Next(0, 4);
                var rs = Rng(g.Salt, doc, 4);
                var abw = doc == g.AbwDropDoc ? Math.Round(g.LastSampleAbw * 0.74m, 2) : Math.Round(ModelAbw(g, doc) * (1m + Noise(rs, 0.02m)), 2);
                var log = Log(g.Batch, Local(day, 8, 10 + rs.Next(0, 40)), LogType.GrowthSampling,
                    doc == g.AbwDropDoc ? "Cast net thrown near the inlet; many small shrimp in the catch. Resample in three days."
                    : g.AbwDropDoc > 0 && doc == g.AbwDropDoc + 3 ? "Resampled across the pond with the cast net."
                    : g.SampleBeforeHarvest && doc == g.LastDoc ? "Sampled across four cast-net points ahead of harvest." : null);
                var typed = doc >= 42;
                var weight = typed ? (decimal?)null : Math.Round(abw * 100m, 1);
                var abwG = typed ? abw : IndicatorCalculator.Abw(weight.Value, 100);
                decimal? estimate = null;
                if (doc >= 40)
                {
                    // EstimatedSurvivalPct represents shrimp still in the pond (% of stocked PL); already-harvested pieces are added back by IndicatorCalculator.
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
                    _context.EntryFlags.Add(new EntryFlag
                    {
                        Id = Guid.NewGuid(), TenantId = _t, Record = EntryFlagRecord.Log, RecordId = log.Id, BatchId = g.Batch.Id, EntryDate = day, EntryLabel = "growth sampling",
                        Kind = "Growth", FlaggedAtUtc = log.ObservedAtUtc, FlaggedByUserId = log.CreatorUserId, Status = EntryFlagStatus.Open,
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

            // ---- Probiotic about every 10 days, dolomite/mineral weekly from DOC 20, CW every 3 or 4 days from DOC 21 ----
            if (doc == nextProbiotic && !harvestDay && g.Probiotic != null)
            {
                nextProbiotic = doc + 9 + Rng(g.Salt, doc, 6).Next(0, 3);
                var kg = Math.Max(0.5m, Math.Round(area / 1000m * 0.5m * 2m) / 2m);
                Apply(g, g.Probiotic, Local(day, 9, 30), kg, "Water and gut probiotic", Math.Round(kg * 10000m / area, 1), "kg/ha", "Activated overnight with molasses, broadcast");
            }

            if (doc == nextDolomite && !harvestDay && g.Dolomite != null)
            {
                nextDolomite = doc + 7;
                var kg = Math.Max(5m, Math.Round(area / 1000m * 15m / 5m) * 5m);
                Apply(g, g.Dolomite, Local(day, 9), kg, g.MineralPurpose, Math.Round(kg * 10000m / area, 0), "kg/ha", g.MineralMethod);
            }

            if (doc == nextCw && doc < g.EndDoc && area >= 1_000m)
            {
                nextCw = doc + 3 + Rng(g.Salt, doc, 7).Next(0, 2);
                var pct = doc < 40 ? 10 : doc < 60 ? 15 : 20;
                var log = Log(g.Batch, Local(day, 7), LogType.PondActivity, $"CW about {pct}% (change water) at high tide");
                _context.PostProductionDetails.Add(new PostProductionDetail { Id = log.Id, TenantId = _t, ActivityType = PostProductionActivity.WaterExchange });
            }
        }

        g.Facts.CumulativeMortality = g.LoggedMortality;
    }

    /// <summary>One day's feedings, with tray leftover readings (DEC-184, DEC-217) and optional extra night feeding (DEC-206).</summary>
    private void FeedDay(Grow g, int doc, DateOnly day, decimal planned, bool midHarvestDay)
    {
        var r = Rng(g.Salt, doc, 1);
        var dayKg = planned * (1m + Noise(r, 0.04m));
        var molt = g.MoltDocs.Contains(doc);
        var clusterDay = g.ClusterDoc > 0 && doc >= g.ClusterDoc && doc < g.ClusterDoc + g.ClusterCounts.Length;
        string reduced = null;
        if (molt)
        {
            dayKg *= 0.7m;
            reduced = "Molting seen in the trays; feed reduced about 30%.";
        }

        if (clusterDay)
        {
            dayKg *= 0.5m;
            reduced = "Feed cut by half while losses are high.";
        }

        for (var n = 1; n <= FeedingHours.Length; n++)
        {
            if (doc == g.MissingFeedDoc && n == 4)
            {
                // Left blank intentionally: shows "Catch up on entry" on Daily records (DEC-50).
                continue;
            }

            string notFed = null;
            if (n == 1 && g.LowDoDocs.Contains(doc)) notFed = "Low DO at dawn; first feeding skipped.";
            else if (n >= 3 && g.RainDocs.Contains(doc)) notFed = "Heavy rain and strong wind; afternoon feeding skipped.";
            else if (n <= 2 && midHarvestDay) notFed = "Harvest this morning; feeding resumed at 2 PM.";
            else if (n >= 3 && doc == g.EndDoc - 1) notFed = "Feed stopped ahead of tomorrow's harvest.";

            if (notFed != null)
            {
                _context.FeedingSessions.Add(new FeedingSession
                {
                    Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _techId, BatchId = g.Batch.Id, FeedDate = day, Session = n,
                    Status = FeedingStatus.NotFed, TrayStatus = FeedingTrayStatus.NotChecked, Notes = notFed, ClientRequestId = Guid.NewGuid(),
                });
                continue;
            }

            var kg = HandRound(dayKg * FeedingShares[n - 1] * (1m + Noise(r, 0.03m)));
            var hour = FeedingHours[n - 1];
            var (trayStatus, trayPct) = TrayReading(g, doc, n, molt, clusterDay, r);
            var session = new FeedingSession
            {
                Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _techId, BatchId = g.Batch.Id, FeedDate = day, Session = n, Status = FeedingStatus.Fed,
                TrayStatus = trayStatus, TrayLeftoverPct = trayPct,
                FedAtTime = $"{hour:00}:{(r.Next(0, 4) == 0 ? r.Next(5, 25) : 0):00}", ClientRequestId = Guid.NewGuid(), Notes = n == 1 ? reduced : null,
            };
            _context.FeedingSessions.Add(session);
            DeductFeed(g, doc, day, hour, kg, session.Id);

            if (doc == g.ConfirmedFlagDoc && n == 4)
            {
                _context.EntryFlags.Add(new EntryFlag
                {
                    Id = Guid.NewGuid(), TenantId = _t, Record = EntryFlagRecord.Feeding, RecordId = session.Id, BatchId = g.Batch.Id, EntryDate = day, EntryLabel = "feeding 4",
                    Kind = "Feeding", FlaggedAtUtc = Local(day, 18, 20), FlaggedByUserId = _techId, Status = EntryFlagStatus.Confirmed,
                    ResolvedAtUtc = Local(day, 19, 5), ResolvedByUserId = _ownerId, Reason = "Checked the sack tally; evening ration stepped up after strong cast-net sample.",
                    Message = $"Evening ration ({kg:0.##} kg) was more than 35% above the previous 3-day evening average.",
                });
            }
        }

        // DEC-206: an extra 5th night feeding when trays came back clean early; Time fed is always recorded.
        if (g.ExtraFeedDocs.Contains(doc) && !molt && !clusterDay && !g.RainDocs.Contains(doc))
        {
            var extraKg = HandRound(dayKg * 0.12m);
            var extraTrays = string.Join(",", Enumerable.Repeat("0", g.TrayCount));
            var extra = new FeedingSession
            {
                Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _techId, BatchId = g.Batch.Id, FeedDate = day, Session = 5, Status = FeedingStatus.Fed,
                TrayStatus = FeedingTrayStatus.Cleared, TrayLeftoverPct = extraTrays, FedAtTime = "21:30", ClientRequestId = Guid.NewGuid(),
                Notes = "Trays empty inside an hour after the 6 PM feeding; small extra night ration.",
            };
            _context.FeedingSessions.Add(extra);
            DeductFeed(g, doc, day, 21, extraKg, extra.Id);
        }
    }

    private void DeductFeed(Grow g, int doc, DateOnly day, int hour, decimal kg, Guid sessionId)
    {
        foreach (var (stage, part) in Split(doc, kg))
        {
            foreach (var (lot, take) in g.Feed[stage].Take(part))
            {
                Move(lot, Local(day, hour), StockMovementType.Usage, -take, g.Batch.Id, sessionId);
            }

            g.Facts.CumulativeFeedKg += part;
        }

        g.Facts.Feeds.Add(new FeedFact { Date = day, Kg = kg });
    }

    /// <summary>Per-tray leftover readings (DEC-184, DEC-217): 0% when cleared, higher on molt/disease/hot afternoons, and an occasional unchecked tray.</summary>
    private static (FeedingTrayStatus Status, string Pct) TrayReading(Grow g, int doc, int sessionNo, bool molt, bool clusterDay, Random r)
    {
        if (g.TrayCount <= 0 || doc < g.TrayStartDoc)
        {
            return (FeedingTrayStatus.NotChecked, null);
        }

        if (doc == g.MissingTrayDoc && sessionNo == 3)
        {
            return (FeedingTrayStatus.NotChecked, null);
        }

        var values = new string[g.TrayCount];
        var anyLeft = false;
        var anyChecked = false;
        var skipLastTray = !molt && !clusterDay && sessionNo == 3 && (doc + g.Salt) % 19 == 0 && g.TrayCount >= 3;

        for (var t = 0; t < g.TrayCount; t++)
        {
            if (skipLastTray && t == g.TrayCount - 1)
            {
                values[t] = string.Empty; // dashed "Tray N —" (not lifted)
                continue;
            }

            var pct = 0;
            if (clusterDay)
            {
                pct = 5 * r.Next(2, 6); // 10% to 25% left during disease / low-DO stress
            }
            else if (molt)
            {
                pct = 5 * r.Next(1, 5); // 5% to 20% left while molting
            }
            else if (sessionNo == 3 && r.Next(0, 5) == 0)
            {
                pct = 5 * r.Next(1, 3); // warm 2 PM feeding occasionally leaves 5% to 10%
            }
            else if (doc > 55 && r.Next(0, 9) == 0)
            {
                pct = 5;
            }

            values[t] = pct.ToString();
            anyChecked = true;
            if (pct > 0)
            {
                anyLeft = true;
            }
        }

        var status = !anyChecked ? FeedingTrayStatus.NotChecked : anyLeft ? FeedingTrayStatus.Leftover : FeedingTrayStatus.Cleared;
        return (status, string.Join(",", values));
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
        var lot = new InventoryLot { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, ItemId = item.Id, LotNumber = lotNumber, ReceivedDate = date, ExpiryDate = date.AddDays(shelfDays), Supplier = supplier, SupplierId = SampleSupplier(supplier), UnitCost = unitCost };
        _context.InventoryLots.Add(lot);
        return lot;
    }

    private readonly Dictionary<(int, string), Guid> _suppliers = new();

    /// <summary>DEC-247: each sample supplier once per farm on Inventory's Suppliers tab, with contact details for the main ones.</summary>
    private Guid SampleSupplier(string name)
    {
        if (_suppliers.TryGetValue((_t, name), out var id))
        {
            return id;
        }

        var s = new StockSupplier { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, Name = name };
        (s.ContactPerson, s.Phone, s.Notes) = name switch
        {
            FeedDealer => ("Mr. Danilo Uy", "0917 123 4501", "Delivers feed on Tuesdays and Fridays. Pay within 30 days."),
            "Agri supply, Bula" => ("Ms. Rhea Santos", "0918 123 4502", "Lime and dolomite by the 50 kg sack."),
            "AquaBac distributor, GenSan" => (null, "0919 123 4503", "Probiotics; order three days ahead."),
            _ => (null, null, null),
        };
        _context.StockSuppliers.Add(s);
        _suppliers[(_t, name)] = s.Id;
        return s.Id;
    }

    private void Receipt(InventoryLot lot, decimal qty) =>
        Move(lot, Local(lot.ReceivedDate, 9), StockMovementType.Receipt, qty, null, reason: "Delivered with the dealer's receipt");

    private StockMovement Move(InventoryLot lot, DateTime at, StockMovementType type, decimal qty, Guid? batchId, Guid? sessionId = null, Guid? sourceLogId = null, string reason = null, Guid? preparationEntryId = null)
    {
        var m = new StockMovement
        {
            TenantId = _t, CreatorUserId = type == StockMovementType.Usage ? _techId : _ownerId, LotId = lot.Id, MovementDateUtc = at, Type = type, Quantity = qty, UnitCost = lot.UnitCost,
            BatchId = batchId, FeedingSessionId = sessionId, SourceLogId = sourceLogId, PreparationEntryId = preparationEntryId, Reason = reason,
        };
        _context.StockMovements.Add(m);
        return m;
    }

    private decimal Balance(InventoryLot lot) => _context.StockMovements.Local.Where(m => m.LotId == lot.Id).Sum(m => m.Quantity);

    /// <summary>
    /// Containers filled by hand around their nominal weight (the last one with the rest), numbered in weighing order.
    /// When the container has a tare weight, each crate keeps its gross weight and tare (DEC-80, DEC-181).
    /// </summary>
    private List<HarvestCrate> CrateTally(decimal totalKg, Random r, ContainerType container, int firstNo = 1)
    {
        var crates = new List<HarvestCrate>();
        var nominal = container.NominalKg ?? 20m;
        var left = totalKg;
        while (left > 0)
        {
            // A full crate reads its usual kg -1 to +2; the last one holds what is left, so no crate is overfilled.
            var kg = left > nominal + 2m ? Math.Round(nominal - 1m + (decimal)r.NextDouble() * 3m, 1) : left;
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
    /// Resolves each out-of-range reading with the first later in-range reading of the same batch and parameter, leaving
    /// voided entries out, as <c>WaterQualityAlertLifecycle</c> does when an entry is saved (DEC-150). Readings already closed
    /// with their batch stay closed.
    /// </summary>
    private void ResolveWaterAlerts()
    {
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

        Save();
    }
}
