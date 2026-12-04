using Capstone.Authorization.Roles;
using Capstone.Compliance;
using Capstone.Domain;
using Capstone.Farms;
using Capstone.Harvests;
using Capstone.Inventory;
using Capstone.Ponds;
using Capstone.Production;
using Capstone.ReferenceData;
using Capstone.Resources;
using Capstone.Sales;
using Capstone.EntityFrameworkCore.Seed.Farms;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;

namespace Capstone.EntityFrameworkCore.Seed.Development;

/// <summary>
/// The capstone defense sample (Seed:SimpleSampleData=true, database FPMS_Simple), DEC-201.
/// <para>
/// Farm 1, USM Aqua GenSan (tenant <c>rkabubba-aqua</c>), Brgy. Siguel, General Santos City: one Owner (Emes Yu), two
/// Technicians (Reteid Ajac, Jun Dacera) and four earthen ponds stocked at 80 to 85 PL/m² (the PNS/BAFS 197 earthen
/// intensive band, 70 to 90). Cycle 2026-02-GSH-01 ran in all four ponds: stocked 2 Feb 2026, partial harvests at DOC
/// 62 to 70, total harvests 18 to 27 Apr (DOC 75 to 84), closed 30 Apr. Cycle 2026-09-SNA-01, stocked 14 Sep 2026, is
/// logged to yesterday (at most DOC 89): EP-01 is near harvest after a partial harvest, EP-02 was emptied by an Emergency
/// harvest (disease) and waits for Close Batch. EP-03 was stocked on its own on 9 Nov 2026 (early culture) and EP-04 is
/// Under maintenance (dike repair).
/// </para>
/// <para>
/// Farm 2, Sarangani Aqualand (tenant <c>sarangani-aqualand</c>), Malapatan, Sarangani: two concrete grow-out tanks,
/// super-intensive, one running cycle (see <see cref="CreateFarm2"/>).
/// </para>
/// Every number comes from the stocking numbers (PL × survival × ABW = kg; feed = FCR × kg), so harvests, survival, FCR,
/// stock and money reconcile; <c>SimpleSampleData_Tests</c> checks it. Fixed random seed: every reseed gives the same
/// numbers. The running cycle follows the seed date. Fictional people and companies; hatcheries are from BFAR's list.
/// </summary>
public partial class SimpleSampleDataBuilder
{
    public const string FarmCode = "rkabubba-aqua";
    public const string Farm2Code = "sarangani-aqualand";

    /// <summary>The fry price the partner farm pays: 36 centavos per PL (seeded on each delivery, not used in any formula).</summary>
    public const decimal FryPricePerPl = 0.36m;

    private static readonly DateOnly ClosedStocking = new(2026, 2, 2);
    private static readonly DateOnly BatchesClosed = new(2026, 4, 29);
    private static readonly DateOnly CycleClosed = new(2026, 4, 30);
    private static readonly DateOnly RunningStocking = new(2026, 9, 14);
    private static readonly DateOnly EarlyStocking = new(2026, 11, 9);
    private const int MaxCultureDays = 90;

    /// <summary>The farm's "Base 10" pricing (DEC-141): ₱210 per kg at 10 g ABW, ₱5 for each gram above or below.</summary>
    private const decimal Base10Price = 210m;
    private const decimal Base10AbwG = 10m;
    private const decimal Base10StepPerG = 5m;

    private readonly CapstoneDbContext _context;
    private readonly DateOnly _today;
    private int _t;
    private long _ownerId;
    private long _techId;
    private long _tech2Id;
    private Dictionary<string, ParameterDefinition> _parameters;
    private ContainerType _banyera;
    private ContainerType _tub;
    private Buyer _processor;
    private Buyer _trader;
    private Buyer _market;
    private Buyer _viajero;
    private int _saleNo;
    private int _pondLotNo;
    private (int Area, int Place, int Farm) _lotPlace;
    private readonly Dictionary<(int Year, int Pond), int> _lotHarvests = new();

    public SimpleSampleDataBuilder(CapstoneDbContext context)
    {
        _context = context;
        _today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8));
    }

    private DateOnly Yesterday => _today.AddDays(-1);

    public void Create()
    {
        CreateFarm1();
        CreateFarm2();
    }

    private void CreateFarm1()
    {
        var farms = new FarmSeedBuilder(_context);
        var pw = SeedOptions.DevelopmentPassword;
        var farm = farms.EnsureFarm(FarmCode, "USM Aqua GenSan", "Purok 4, coastal road", "General Santos City", "South Cotabato", "Siguel");
        var owner = farms.EnsureUser(farm.Id, "emesyu", "Emes", "Yu", StaticRoleNames.Tenants.FarmOwner, pw);
        var reteid = farms.EnsureUser(farm.Id, "rajac", "Reteid", "Ajac", StaticRoleNames.Tenants.FarmTechnician, pw);
        var jun = farms.EnsureUser(farm.Id, "jdacera", "Jun", "Dacera", StaticRoleNames.Tenants.FarmTechnician, pw);

        if (_context.Ponds.IgnoreQueryFilters().Any(p => p.TenantId == farm.Id))
        {
            return;
        }

        (_t, _ownerId, _techId, _tech2Id) = (farm.Id, owner.Id, reteid.Id, jun.Id);
        (_saleNo, _pondLotNo) = (0, 0);
        _lotHarvests.Clear();
        _parameters = _context.ParameterDefinitions.AsNoTracking().ToDictionary(p => p.Id);

        var profile = _context.FarmProfiles.IgnoreQueryFilters().First(p => p.Id == _t);
        var settings = _context.FarmSettings.IgnoreQueryFilters().First(s => s.Id == _t);
        profile.PostalCode = "9500";
        profile.ContactName = "Emes Yu";
        profile.ContactPhone = "0917 000 1111";
        profile.TotalAreaHectares = 0.8m;
        profile.FarmingSystem = FarmingSystem.Intensive;
        // The farm tests water every day (DEC-94 switch, kept for older screens); what is due is the schedule below.
        profile.WaterQualityDaily = true;
        // Earthen ponds at 70 to 90 PL/m² are the intensive band (PNS/BAFS 197 Annex C). The logbook says "semi-intensive":
        // the farm is asked to confirm (DEC-201).
        settings.FarmingSystem = FarmingSystem.Intensive;
        settings.FeedingTimes = FeedingSchedule.DefaultTimes;
        // Farm practice: DO and salinity every day; other readings when taken (DEC-195, DEC-196).
        settings.WaterScheduleJson = DailyDoAndSalinity;
        settings.UnsoldFollowUpDays = 7;
        settings.DefaultHarvestTargetAbwG = 16m;
        settings.DefaultMaxCultureDays = MaxCultureDays;
        settings.BaseAbwPricingSchemesJson = JsonSerializer.Serialize(new[]
        {
            new { Id = Guid.NewGuid(), Name = "Base 10 g", BasePricePerKg = Base10Price, BaseAbwG = Base10AbwG, StepPerG = Base10StepPerG, IsActive = true },
        });
        // Harvest lot code identity (DEC-83): General Santos (0), Siguel (22), the first farm there (01).
        _lotPlace = (LotPlaces.GenSanArea, 22, 1);
        (profile.LotAreaCode, profile.LotPlaceCode, profile.LotFarmNumber) = _lotPlace;
        _context.SaveChanges();

        SeedFarm1Documents();
        SeedFarm1();
    }

    private static readonly string DailyDoAndSalinity = WaterSchedule.Write(new[]
    {
        new WaterScheduleItem { Code = ParameterCodes.DO, Times = 1, PeriodDays = 1 },
        new WaterScheduleItem { Code = ParameterCodes.Salinity, Times = 1, PeriodDays = 1 },
    });

    private void SeedFarm1()
    {
        // ---- Ponds: four earthen ponds, built in Nov 2023 ----
        var prefix = _context.PondNamePrefixes.IgnoreQueryFilters().First(x => x.TenantId == _t && x.ShortCode == "EP");
        var ponds = new[]
        {
            AddPond(prefix, 1, 50m, 40m, PondConstructionType.Earthen),  // 2,000 m²
            AddPond(prefix, 2, 50m, 30m, PondConstructionType.Earthen),  // 1,500 m²
            AddPond(prefix, 3, 40m, 30m, PondConstructionType.Earthen),  // 1,200 m²
            AddPond(prefix, 4, 40m, 30m, PondConstructionType.Earthen),  // 1,200 m²
        };
        var pls = new long[] { 170_000, 127_500, 96_000, 96_000 }; // 85, 85, 80 and 80 PL/m²

        // ---- Hatcheries: three BFAR-accredited P. vannamei hatcheries of Region XII (BFAR list as of 30 Nov 2025), and one pending ----
        var gsh = Hatchery("Gensan Shrimp Hatchery (Charoen Pokphand Foods Philippines Corporation)", "GSH", "Brgy. Tinoto, Maasim, Sarangani Province", "HA01-R12SAR-02092013-RNW101725", new DateOnly(2025, 10, 17), new DateOnly(2028, 10, 17));
        var sna = Hatchery("Sto. Niño Aquaculture Corporation (larval rearing facility)", "SNA", "Brgy. Tuyan, Malapatan, Sarangani Province", "HA02-R12SAR-02092013-RNW101725", new DateOnly(2025, 10, 17), new DateOnly(2028, 10, 17));
        var rdx = Hatchery("RDEX Food International Philippines, Inc.", "RDX", "Bawing, General Santos City", "HA03-R12-GSC-080718-RNW111521", new DateOnly(2021, 11, 15), new DateOnly(2027, 8, 15));
        var pending = new HatcherySource
        {
            TenantId = _t, CreatorUserId = _ownerId, Name = "Glan Coastal Hatchery (sample)", ShortCode = "GCH", Address = "Glan, Sarangani Province",
            AccreditationStatus = AccreditationStatus.Pending,
        };
        _context.HatcherySources.Add(pending);
        _context.SaveChanges();

        // ---- Buyers: a processor (Base 10 on its own scale or the farm's), a trader, a market vendor and a viajero ----
        _processor = new Buyer { TenantId = _t, CreatorUserId = _ownerId, BuyerType = BuyerType.Company, Name = "Calumpang Shrimp Processing Corp. (sample)", ContactPerson = "Q. Alvarez", Phone = "0920 777 8888", Address = "Calumpang Industrial Area, General Santos City" };
        _trader = new Buyer { TenantId = _t, CreatorUserId = _ownerId, BuyerType = BuyerType.Company, Name = "Bawing Bay Seafood Trading (sample)", ContactPerson = "M. Lagura", Phone = "0918 444 2020", Address = "Purok 2, Brgy. Siguel, General Santos City" };
        _market = new Buyer { TenantId = _t, CreatorUserId = _ownerId, BuyerType = BuyerType.Individual, Name = "Rosa Villanueva", Phone = "0921 999 0000", Address = "Dadiangas public market, stall 14" };
        _viajero = new Buyer { TenantId = _t, CreatorUserId = _ownerId, BuyerType = BuyerType.Individual, Name = "Nestor Galo", Phone = "0935 222 1414", Address = "Brgy. Labangal, General Santos City" };
        _context.Buyers.AddRange(_processor, _trader, _market, _viajero);

        // Harvest containers (DEC-80, DEC-181): the farm's banyeras (weighed with the crate, 1.6 kg tare) and the processor's tubs.
        _banyera = new ContainerType { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, Name = "Banyera 20 kg", Kind = "Crate", NominalKg = 20m, TareKg = 1.6m, SortOrder = 1, IsDefault = true };
        _tub = new ContainerType { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, Name = "Tub 25 kg – Calumpang Processing", Kind = "Crate", BuyerId = _processor.Id, NominalKg = 25m, TareKg = 1.2m, SortOrder = 2 };
        _context.ContainerTypes.AddRange(_banyera, _tub);

        // ---- Stock items: feeds by code, and the pond stocks the farm uses ----
        var feeds = FeedCodes.Select((f, i) => new InventoryItem
        {
            TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.Feed, Brand = f.Brand, ProductName = f.Product, Code = f.Code, FeedType = f.Type,
            BaiRegistrationNo = $"BAI-SAMPLE-{i + 1:0000}", Unit = "kg", PackSize = f.Pack, PackLabel = f.PackLabel,
            // Only the grow-out feeds in use are watched for reorder; the starter codes are bought per cycle.
            ReorderLevel = i >= 4 ? f.Pack * 3 : null,
        }).ToArray();
        var probiotic = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Probiotic", Brand = "AquaBac", ProductName = "Bacillus probiotic", Code = "PB", Unit = "kg", ReorderLevel = 2, PackSize = 1m, PackLabel = "pack" };
        var dolomite = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Lime", Brand = "Local", ProductName = "Dolomite lime", Code = "DL", Unit = "kg", ReorderLevel = 50, PackSize = 50m, PackLabel = "bag" };
        var aglime = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Lime", Brand = "Local", ProductName = "Agricultural lime (CaCO₃)", Code = "AL", Unit = "kg", PackSize = 50m, PackLabel = "bag" };
        var chlorine = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Disinfectant", Brand = "Local", ProductName = "Calcium hypochlorite 70%", Code = "CL", Unit = "kg", ActiveIngredient = "Calcium hypochlorite", PackSize = 45m, PackLabel = "drum" };
        var iodine = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Disinfectant", Brand = "AquaGuard", ProductName = "Povidone-iodine 10%", Code = "IOD", Unit = "L", ActiveIngredient = "Povidone-iodine", DefaultWithdrawalDays = 3, PackSize = 1m, PackLabel = "bottle" };
        _context.InventoryItems.AddRange(feeds);
        _context.InventoryItems.AddRange(probiotic, dolomite, aglime, chlorine, iodine);
        _context.SaveChanges();
        var stock = new PondStocks(probiotic, dolomite, aglime, chlorine, iodine);

        // ---- Cycle 1: 2026-02-GSH-01, closed ----
        var closed = SeedClosedCycle(ponds, pls, gsh, feeds, stock);

        // EP-04: Under maintenance since May (north dike seepage found while drying).
        var ep04 = ponds[3];
        ep04.ManualStatus = PondManualStatus.UnderMaintenance;
        _context.PondHistories.Add(new PondHistory
        {
            TenantId = _t, CreatorUserId = _ownerId, PondId = ep04.Id, ChangeDateUtc = Local(new DateOnly(2026, 5, 6), 9), ChangeType = PondChangeType.StatusChange,
            Description = "Status changed to Under maintenance: seepage along the north dike; dike to be re-compacted and the monk gate boards replaced.",
        });

        // ---- Cycle 2: 2026-09-SNA-01, running (EP-01 near harvest, EP-02 emptied by an Emergency harvest) ----
        var running = SeedRunningCycle(ponds, pls, sna, feeds, stock);

        // ---- EP-03: stocked on its own on 9 Nov 2026, early culture ----
        var early = SeedEarlyCycle(ponds[2], rdx, feeds, stock);

        SeedFarm1Technicians(closed, running, early);
        SeedFarm1Deliveries(sna, pending);
        ResolveWaterAlerts();

        foreach (var code in new[] { "2026-02-GSH", "2026-09-SNA", "2026-11-RDX" })
        {
            _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.CycleCode, Scope = code, NextValue = 2 });
        }

        _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.DispatchReceipt, Scope = "2026", NextValue = _saleNo + 1 });
        foreach (var pond in ponds)
        {
            _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.HarvestLot, Scope = $"P{pond.LotNumber}-2026", NextValue = _lotHarvests.GetValueOrDefault((2026, pond.LotNumber.Value)) + 1 });
        }

        _context.SaveChanges();
    }

    private sealed record PondStocks(InventoryItem Probiotic, InventoryItem Dolomite, InventoryItem AgLime, InventoryItem Chlorine, InventoryItem Iodine);

    // ================================================================ cycle 1: Feb to Apr 2026, closed

    private List<Grow> SeedClosedCycle(Pond[] ponds, long[] pls, HatcherySource hatchery, InventoryItem[] feeds, PondStocks stock)
    {
        var stocking = ClosedStocking;
        var accreditation = _context.HatcheryCertificates.Local.First(c => c.HatcheryId == hatchery.Id);
        PrepareRound(ponds, stocking, stock, "260108");

        // The fry: 489,500 PL counted at the farm against 480,000 on the hatchery's papers (DEC-93); all stocked.
        var delivery = Delivery(hatchery, stocking, "26-1-04-01-07-02", 13, plOnPapers: 480_000, plCounted: pls.Sum(), "SFSC-2026-GSH-0202",
            "Picked up at the hatchery in Brgy. Tinoto, Maasim before dawn; oxygenated bags packed at 01:30, by truck to the farm.");
        var cycle = Cycle("2026-02-GSH-01", delivery);

        // Each code bought a few days before the ponds start on it; the receipt quantities follow from what was fed.
        var feed = FeedCodes.Select((f, s) => Stock(NewLot(feeds[s], $"{f.Code}-{stocking.AddDays(f.FromDoc - 3):yyMMdd}", f.CostPerKg, stocking.AddDays(f.FromDoc - 3), FeedDealer))).ToArray();
        var probiotic = NewLot(stock.Probiotic, "PB-260128", 1150m, new DateOnly(2026, 1, 28), "AquaBac distributor, GenSan");
        var dolomite = NewLot(stock.Dolomite, "DL-260215", 7m, new DateOnly(2026, 2, 15), "Agri supply, Bula");

        // Survival 0.76 to 0.82, ABW 15.6 to 17.5 g, FCR 1.32 to 1.50: a normal dry-season cycle.
        var plans = new[]
        {
            new Grow { EndDoc = 80, Survival = 0.80m, FinalAbw = 16.8m, Fcr = 1.38m, PartialDoc = 62, PartialShare = 0.25m, RainDocs = new[] { 33 }, MoltDocs = new[] { 28, 49 } },
            new Grow { EndDoc = 84, Survival = 0.78m, FinalAbw = 17.5m, Fcr = 1.45m, PartialDoc = 66, PartialShare = 0.22m, RainDocs = new[] { 33 }, MoltDocs = new[] { 30, 55 }, LowDoDocs = new[] { 47 } },
            new Grow { EndDoc = 75, Survival = 0.82m, FinalAbw = 15.6m, Fcr = 1.32m, RainDocs = new[] { 33 }, MoltDocs = new[] { 26, 51 } },
            new Grow
            {
                EndDoc = 83, Survival = 0.76m, FinalAbw = 17.2m, Fcr = 1.50m, PartialDoc = 70, PartialShare = 0.20m, RainDocs = new[] { 33 }, MoltDocs = new[] { 31 },
                ClusterDoc = 52, ClusterCounts = new[] { 300, 880, 350 }, ClusterCause = MortalityCause.Disease, ClusterDisease = "Suspected white feces disease",
                ClusterSymptoms = "White fecal strings on the water surface; empty guts", ClusterResponse = "Feed cut by half for three days; probiotic in feed; CW 20%",
            },
        };

        var grows = new List<Grow>();
        for (var i = 0; i < ponds.Length; i++)
        {
            var g = plans[i];
            (g.Pond, g.Pl, g.Stocking, g.LastDoc, g.Salt, g.Wet) = (ponds[i], pls[i], stocking, g.EndDoc, 100 + i, false);
            (g.Feed, g.Probiotic, g.Dolomite) = (feed, probiotic, dolomite);
            g.Batch = Stock(cycle, g, ((char)('A' + i)).ToString(), hatchery.DescribeCertification(accreditation, null, stocking));
            LogDays(g);
            grows.Add(g);
        }

        _context.SaveChanges();

        // ---- Harvests: partials to the local buyers for cash, totals mostly to the processor ----
        foreach (var g in grows)
        {
            if (g.PartialDoc > 0)
            {
                var abw = Math.Round(ModelAbw(g, g.PartialDoc), 1);
                var h = Harvest(g, g.PartialDoc, 4, HarvestType.Partial, g.PartialPieces * abw / 1000m, abw, _banyera, _trader, WeighedBy.Farm);
                var day = g.Stocking.AddDays(g.PartialDoc);
                var parts = Share(h.Crates, h.TotalKg * 0.35m, h.TotalKg * 0.40m);
                Sell(h, _trader, day, parts[0], Pay.Cash);
                Sell(h, _market, day, parts[1], Pay.Cash);
                Sell(h, _viajero, day, parts[2], Pay.Cash);
            }

            {
                var buyerScale = g.Pond.PondCode == "EP-03";
                var abw = Math.Round(g.FinalAbw * (1m + Noise(Rng(g.Salt, g.EndDoc, 8), 0.01m)), 1);
                var kg = ModelAlive(g, g.EndDoc) * abw / 1000m;
                var h = Harvest(g, g.EndDoc, 3, HarvestType.Total, kg, abw, buyerScale ? _tub : _banyera, _processor, buyerScale ? WeighedBy.Buyer : WeighedBy.Farm, setAsideKg: 5m + g.Salt % 4);
                var day = g.Stocking.AddDays(g.EndDoc);
                var parts = Share(h.Crates.SkipLast(1).ToList(), h.TotalKg * 0.83m);
                // EP-02's processor sale was paid by bank transfer three days later; the rest in cash on the day.
                Sell(h, _processor, day, parts[0], g.Pond.PondCode == "EP-02" ? Pay.Bank : Pay.Cash, day.AddDays(3));
                Sell(h, _market, day, parts[1], Pay.Cash);
                Discard(h, new List<HarvestCrate> { h.Crates.Last() }, DisposalReason.StaffOrHomeUse, "Shared with the farm staff and the household");
            }

            PostHarvest(g, g.Stocking.AddDays(g.EndDoc));
            CloseBatch(g, BatchesClosed);
        }

        cycle.Status = CycleStatus.Closed;
        cycle.Outcome = CycleOutcome.Completed;
        cycle.ClosedAtUtc = Local(CycleClosed, 11);
        cycle.ClosedByUserId = _ownerId;
        _context.SaveChanges();

        // Receipts in whole packs; the opened remainder counted at the cycle's close went bad over the lean season.
        foreach (var lot in feed.SelectMany(f => f.Lots).Select(l => l.Lot).Append(probiotic).Append(dolomite))
        {
            var used = -Balance(lot);
            var item = _context.InventoryItems.Local.First(x => x.Id == lot.ItemId);
            Receipt(lot, Packs(used, item.PackSize ?? 1m));
            var left = Balance(lot);
            if (left > 0)
            {
                Move(lot, Local(new DateOnly(2026, 5, 15), 15), StockMovementType.Adjustment, -left, null, reason: "Stock count after the cycle: opened sacks caked over the lean season, written off");
            }
        }

        _context.SaveChanges();
        return grows;
    }

    // ================================================================ cycle 2: from 14 Sep 2026, running

    private List<Grow> SeedRunningCycle(Pond[] ponds, long[] pls, HatcherySource hatchery, InventoryItem[] feeds, PondStocks stock)
    {
        var stocking = RunningStocking;
        var lastDoc = Math.Clamp(Yesterday.DayNumber - stocking.DayNumber, 1, MaxCultureDays - 1);
        var accreditation = _context.HatcheryCertificates.Local.First(c => c.HatcheryId == hatchery.Id);
        PrepareRound(ponds.Take(2).ToArray(), stocking, stock, "260818");

        // 301,250 counted at the farm against 300,000 on the papers (DEC-93); 2,150 dead on arrival and 1,600 weak PL
        // discarded after the stress test, so 297,500 were stocked.
        var stocked = pls[0] + pls[1];
        var delivery = Delivery(hatchery, stocking, "26-1-06-01-03-09", 12, plOnPapers: 300_000, plCounted: stocked + 3_750, "SFSC-2026-SNA-0914",
            "Delivered by the hatchery truck from Brgy. Tuyan, Malapatan; oxygenated bags packed at 02:00.");
        _context.FryDeliveryShortfalls.Add(new FryDeliveryShortfall { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = delivery.Id, Reason = ShortfallReason.DeadOnArrival, Count = 2_150, Note = "Dead in the bags on arrival (two bags warm)" });
        _context.FryDeliveryShortfalls.Add(new FryDeliveryShortfall { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = delivery.Id, Reason = ShortfallReason.Discarded, Count = 1_600, Note = "Weak PL from the stress test, not stocked" });
        var cycle = Cycle("2026-09-SNA-01", delivery);

        var feed = FeedCodes.Select((f, s) =>
        {
            var date = stocking.AddDays(f.FromDoc - 3);
            var fs = Stock(NewLot(feeds[s], $"{f.Code}-{date:yyMMdd}", f.CostPerKg, date, FeedDealer), s == FeedCodes.Length - 1 ? 600m : null);
            if (s == FeedCodes.Length - 1)
            {
                // N315 comes in two deliveries; the second is nearly used up, so the dashboard shows it as low.
                var second = stocking.AddDays(72) <= Yesterday ? stocking.AddDays(72) : Yesterday;
                fs.Lots.Add((NewLot(feeds[s], $"{f.Code}-{second:yyMMdd}", f.CostPerKg + 2m, second, FeedDealer), null));
            }

            return fs;
        }).ToArray();
        var probiotic = NewLot(stock.Probiotic, "PB-260905", 1180m, new DateOnly(2026, 9, 5), "AquaBac distributor, GenSan");
        var dolomite = NewLot(stock.Dolomite, "DL-261001", 7.5m, new DateOnly(2026, 10, 1), "Agri supply, Bula");

        // EP-01: target 18 g at DOC 87 (later when seeded after that); a partial harvest at DOC 68; a power cut four days
        // before the last logged day, with low DO and a high-mortality morning. Rainy season: lower salinity, rain days.
        var endDoc = Math.Max(87, lastDoc + 2);
        var ep01 = new Grow
        {
            EndDoc = endDoc, Survival = 0.82m, FinalAbw = Math.Round(CurveAt(endDoc) * 1.10m, 2), Fcr = 1.40m, PartialDoc = 68, PartialShare = 0.20m, Wet = true,
            RainDocs = new[] { 9, 23, 24, 37, 51, 52, 64 }, MoltDocs = new[] { 27, 44, 60 }, LowDoDocs = new[] { lastDoc - 4 }, SampleBeforeHarvest = true,
            ClusterDoc = lastDoc - 4, ClusterCounts = new[] { 1_500, 640, 280 }, ClusterCause = MortalityCause.WaterQuality,
            ClusterSymptoms = "Shrimp gasping at the pond edges at dawn after a power interruption (01:00 to 04:30)",
            ClusterResponse = "Generator and spare paddlewheel on; feed cut by half; CW 20% at high tide",
        };

        // EP-02: disease from DOC 59, an Emergency harvest at DOC 66 that emptied the pond.
        var ep02 = new Grow
        {
            EndDoc = 66, Survival = 0.69m, FinalAbw = Math.Round(CurveAt(66) * 1.03m, 2), Fcr = 1.55m, Wet = true,
            RainDocs = new[] { 9, 23, 24, 37, 51, 52, 64 }, MoltDocs = new[] { 29, 47 },
            ClusterDoc = 59, ClusterCounts = new[] { 260, 540, 1_200, 1_650, 2_100, 2_600 }, ClusterCause = MortalityCause.Disease,
            ClusterDisease = "Suspected vibriosis (AHPND not confirmed)", ClusterSymptoms = "Pale, soft shrimp at the dike; empty guts; red tails",
            ClusterResponse = "Feed cut by half; iodine disinfectant; sample sent to the BFAR lab",
        };

        var grows = new List<Grow>();
        foreach (var (g, i) in new[] { (ep01, 0), (ep02, 1) })
        {
            (g.Pond, g.Pl, g.Stocking, g.Salt) = (ponds[i], pls[i], stocking, 200 + i);
            g.LastDoc = Math.Min(lastDoc, g.EndDoc);
            (g.Feed, g.Probiotic, g.Dolomite) = (feed, probiotic, dolomite);
            g.Batch = Stock(cycle, g, ((char)('A' + i)).ToString(), hatchery.DescribeCertification(accreditation, null, stocking));
            LogDays(g);
            grows.Add(g);
        }

        // EP-02's disinfection on the second day of high losses; the 3-day withdrawal ended before the harvest.
        if (ep02.LastDoc >= 61)
        {
            var lot = NewLot(stock.Iodine, "IOD-261110", 650m, stocking.AddDays(57), "Aqua vet supply, GenSan", 720);
            Apply(ep02, lot, Local(stocking.AddDays(60), 10), 2m, "Rising losses, suspected vibriosis", 1.3m, "L/1,000 m²", "Diluted in a pail, broadcast over the pond", withdrawalDays: 3);
            Receipt(lot, 4m);
        }

        _context.SaveChanges();

        // ---- EP-01: partial harvest at DOC 68, one sale part-paid and one unpaid (both overdue), some kept for home use ----
        if (ep01.LastDoc >= ep01.PartialDoc)
        {
            var abw = Math.Round(ModelAbw(ep01, ep01.PartialDoc), 1);
            var h = Harvest(ep01, ep01.PartialDoc, 4, HarvestType.Partial, ep01.PartialPieces * abw / 1000m, abw, _banyera, _processor, WeighedBy.Farm, setAsideKg: 6m);
            var day = stocking.AddDays(ep01.PartialDoc);
            var parts = Share(h.Crates.SkipLast(1).ToList(), 190m, 130m);
            var processorSale = Sell(h, _processor, day, parts[0], Pay.Partial, partAmount: 25_000m);
            Sell(h, _market, day, parts[1], Pay.Cash);
            Sell(h, _viajero, day, parts[2], Pay.Unpaid);
            Discard(h, new List<HarvestCrate> { h.Crates.Last() }, DisposalReason.StaffOrHomeUse, "Kept for the farm household");
            processorSale.Payments.First().Note = "Part payment on delivery; balance due in 7 days";
        }

        // ---- EP-02: Emergency harvest at DOC 66 (disease), no shrimp left; partly sold, some spoiled, the rest held on ice ----
        if (ep02.LastDoc >= ep02.EndDoc)
        {
            var abw = Math.Round(ep02.FinalAbw, 1);
            var h = Harvest(ep02, ep02.EndDoc, 5, HarvestType.Emergency, ModelAlive(ep02, ep02.EndDoc) * abw / 1000m, abw, _banyera, _processor, WeighedBy.Farm, setAsideKg: 25m, details: e =>
            {
                // Set before the first save: the database checks the Emergency fields (CK_FpmsHarvests_Emergency).
                e.ShrimpLeft = false;
                e.EmergencyReason = EmergencyReason.DiseaseConcern;
                e.EmergencyNote = "Losses rising for a week after a vibriosis scare; the whole pond was harvested to save the crop.";
                e.SmoothShell = false;
                e.QualityNotes = "Some soft shells and red tails in the sample.";
            });
            var day = stocking.AddDays(ep02.EndDoc);
            var parts = Share(h.Crates.SkipLast(1).ToList(), h.TotalKg * 0.78m, 120m);
            Sell(h, _processor, day, parts[0], Pay.Bank, day.AddDays(3));
            Sell(h, _trader, day, parts[1], Pay.Cash);
            Discard(h, new List<HarvestCrate> { h.Crates.Last() }, DisposalReason.SpoiledOrLost, "Soft and broken shrimp set aside at weighing");
            // parts[2] is not sold yet: followed up after the farm's 7 days (DEC-140).
            ep02.Batch.ApplyHarvestOutcome(h.EmptiesPond, wasFinal: false);
            PostHarvest(ep02, day);
        }

        _context.SaveChanges();

        // Receipts: whole packs plus a spare; N315's second delivery is nearly used up; the dolomite delivered on
        // 28 Nov was used before its receipt was entered, so its lot shows negative stock (DEC-15 ledger, no money).
        foreach (var (fs, s) in feed.Select((f, s) => (f, s)))
        {
            for (var k = 0; k < fs.Lots.Count; k++)
            {
                var (lot, cap) = fs.Lots[k];
                var used = fs.Used.GetValueOrDefault(lot.Id);
                Receipt(lot, cap ?? Packs(used, FeedCodes[s].Pack) + FeedCodes[s].Pack * (s >= 4 ? 1 : 0));
            }
        }

        Receipt(probiotic, Packs(-Balance(probiotic), 1m) + 6m);
        var dolomiteUsed = -Balance(dolomite);
        Receipt(dolomite, Math.Max(0m, Math.Floor((dolomiteUsed - 20m) / 50m) * 50m));
        dolomite.Supplier = "Agri supply, Bula (second delivery of 28 Nov not entered yet)";
        _context.SaveChanges();
        return grows;
    }

    // ================================================================ EP-03: from 9 Nov 2026, early culture

    private List<Grow> SeedEarlyCycle(Pond pond, HatcherySource hatchery, InventoryItem[] feeds, PondStocks stock)
    {
        var stocking = EarlyStocking;
        var lastDoc = Math.Clamp(Yesterday.DayNumber - stocking.DayNumber, 0, MaxCultureDays - 1);
        if (lastDoc < 1)
        {
            return new List<Grow>();
        }

        var accreditation = _context.HatcheryCertificates.Local.First(c => c.HatcheryId == hatchery.Id);
        PrepareRound(new[] { pond }, stocking, stock, "261015");
        var delivery = Delivery(hatchery, stocking, "26-0-22-02-05-11", 14, plOnPapers: 95_000, plCounted: 96_000, null,
            "Picked up at the hatchery in Bawing; oxygenated bags. SFSC to follow from the hatchery.");
        var cycle = Cycle("2026-11-RDX-01", delivery);

        var feed = FeedCodes.Select((f, s) =>
        {
            var date = stocking.AddDays(Math.Min(f.FromDoc - 3, lastDoc));
            return Stock(NewLot(feeds[s], $"{f.Code}-{date:yyMMdd}-B", f.CostPerKg, date, FeedDealer));
        }).ToArray();
        var probiotic = _context.InventoryLots.Local.First(l => l.LotNumber == "PB-260905");
        var dolomite = _context.InventoryLots.Local.First(l => l.LotNumber == "DL-261001");

        // Three days before the last logged day a cast-net sample near the inlet came out 26% below the one before, flagged
        // for a check (DEC-188); the resample on the last logged day is back on the curve.
        // Dawn DO below 4 ppm on the last logged day; no later reading yet, so the alert is open.
        var g = new Grow
        {
            EndDoc = 85, Survival = 0.80m, FinalAbw = 16.6m, Fcr = 1.40m, Wet = true, Salt = 300, Pond = pond, Pl = 96_000, Stocking = stocking, LastDoc = lastDoc,
            RainDocs = new[] { 6, 15 }, MoltDocs = new[] { 18 }, LowDoDocs = lastDoc >= 10 ? new[] { lastDoc } : Array.Empty<int>(), AbwDropDoc = lastDoc >= 20 ? lastDoc - 3 : 0,
            Feed = feed, Probiotic = probiotic, Dolomite = dolomite,
        };
        g.Batch = Stock(cycle, g, "A", hatchery.DescribeCertification(accreditation, null, stocking));
        LogDays(g);
        _context.SaveChanges();

        // Receipts in whole packs; N313 with ten spare sacks, and N314 bought ahead for DOC 41.
        foreach (var (fs, s) in feed.Select((f, s) => (f, s)))
        {
            var lot = fs.Lots[0].Lot;
            var used = fs.Used.GetValueOrDefault(lot.Id);
            if (used > 0 || s == 4)
            {
                Receipt(lot, Packs(used, FeedCodes[s].Pack) + (s == 4 ? 10 * FeedCodes[s].Pack : 0m));
            }
        }

        var ahead = NewLot(feeds[5], $"N314-{Yesterday.AddDays(-5):yyMMdd}", FeedCodes[5].CostPerKg, Yesterday.AddDays(-5), FeedDealer);
        Receipt(ahead, 25 * FeedCodes[5].Pack);
        // Lots bought but not used yet would be empty: remove the ones for codes still to come.
        foreach (var (fs, s) in feed.Select((f, s) => (f, s)).Where(x => x.s != 4 && x.f.Used.Count == 0))
        {
            _context.InventoryLots.Remove(fs.Lots[0].Lot);
        }

        _context.SaveChanges();
        return new List<Grow> { g };
    }

    // ================================================================ building blocks

    private const string FeedDealer = "Feed dealer, National Highway, GenSan";

    private FeedStock Stock(InventoryLot lot, decimal? cap = null)
    {
        var fs = new FeedStock();
        fs.Lots.Add((lot, cap));
        return fs;
    }

    private Pond AddPond(PondNamePrefix prefix, int number, decimal lengthM, decimal widthM, PondConstructionType type, decimal? areaM2 = null, string aeration = null)
    {
        var earthen = type == PondConstructionType.Earthen;
        var pond = new Pond
        {
            TenantId = _t, CreatorUserId = _ownerId, CreationTime = Local(new DateOnly(2023, 11, 6), 9), PrefixId = prefix.Id, Number = number, PondCode = PondNaming.FormatCode(prefix.ShortCode, number),
            LotNumber = ++_pondLotNo, LengthM = areaM2.HasValue ? null : lengthM, WidthM = areaM2.HasValue ? null : widthM, AreaM2 = areaM2 ?? lengthM * widthM,
            MaxDepthM = earthen ? 1.4m : 1.5m, ConstructionType = type,
            InletType = earthen ? "PVC pipe with 300-micron filter bag" : "Pumped from the reservoir through a sand filter and UV",
            OutletType = earthen ? "Monk with gate boards" : "Central drain with standpipe",
            AerationSystem = aeration ?? (lengthM * widthM >= 1_500m ? "Paddlewheel x4, 1 hp each" : "Paddlewheel x3, 1 hp each"),
        };
        _context.Ponds.Add(pond);
        _context.SaveChanges();
        _context.PondHistories.Add(new PondHistory
        {
            TenantId = _t, CreatorUserId = _ownerId, PondId = pond.Id, ChangeDateUtc = pond.CreationTime, ChangeType = PondChangeType.Created,
            Description = $"Pond {pond.PondCode} ({PondNaming.DisplayName(prefix.Name, number)}) created ({pond.AreaM2:0.##} m², max depth {pond.MaxDepthM:0.##} m). Status Available.",
        });
        return pond;
    }

    private HatcherySource Hatchery(string name, string shortCode, string address, string accreditationNo, DateOnly issued, DateOnly expires)
    {
        var h = new HatcherySource
        {
            TenantId = _t, CreatorUserId = _ownerId, Name = name, ShortCode = shortCode, Address = address,
            BfarAccreditationNo = accreditationNo, AccreditationStatus = AccreditationStatus.Accredited,
        };
        _context.HatcherySources.Add(h);
        _context.SaveChanges();
        // DEC-161: each BFAR accreditation number is a row in the hatchery's certificate history.
        _context.HatcheryCertificates.Add(new HatcheryCertificate
        {
            TenantId = _t, CreatorUserId = _ownerId, HatcheryId = h.Id, CertificateType = CertificateType.BfarAccreditation, CertificateNo = accreditationNo, IssueDate = issued, ExpiryDate = expires,
        });
        return h;
    }

    /// <summary>Pond preparation before stocking: drain, dry and till, lime, fill through filter bags, chlorinate, condition.</summary>
    private void PrepareRound(Pond[] ponds, DateOnly stocking, PondStocks stock, string lotSuffix)
    {
        var start = stocking.AddDays(-25);
        var lime = NewLot(stock.AgLime, $"AL-{lotSuffix}", 5.5m, start.AddDays(10), "Agri supply, Bula", 720);
        var chlorine = NewLot(stock.Chlorine, $"CL-{lotSuffix}", 140m, start.AddDays(15), "Aqua vet supply, GenSan", 720);
        decimal limeUsed = 0, chlorineUsed = 0;
        foreach (var pond in ponds)
        {
            var round = new PondPreparationRound
            {
                TenantId = _t, CreatorUserId = _techId, PondId = pond.Id, StartedAtUtc = Local(start, 7),
                PreparedAtUtc = Local(stocking.AddDays(-2), 15), PreparedByUserId = _techId, UsedAtUtc = Local(stocking, 7),
            };
            _context.PondPreparationRounds.Add(round);
            _context.SaveChanges();
            var limeKg = Math.Round(pond.AreaM2 / 1000m * 100m / 50m) * 50m;
            var chlorineKg = Math.Round(pond.AreaM2 / 1000m * 20m);
            foreach (var (offset, text) in new[]
            {
                (0, "Drained the pond; bottom left to dry in the sun."),
                (6, "Bottom cracked dry; tilled and leveled; sludge pushed out at the monk."),
                (10, $"Agricultural lime applied ({limeKg:0} kg, about 1 t/ha) on the bottom and dikes."),
                (15, "Filled to 1.2 m with seawater through 300-micron filter bags."),
                (16, $"Chlorinated with calcium hypochlorite 70% ({chlorineKg:0} kg); paddlewheels on."),
                (21, "No chlorine left in the test; fertilizer and probiotic for the water color."),
            })
            {
                _context.PondPreparationEntries.Add(new PondPreparationEntry { TenantId = _t, CreatorUserId = _techId, RoundId = round.Id, ObservedAtUtc = Local(start.AddDays(offset), 9), Description = text });
            }

            Move(lime, Local(start.AddDays(10), 9), StockMovementType.Usage, -limeKg, null, reason: $"Pond preparation {pond.PondCode}");
            Move(chlorine, Local(start.AddDays(16), 9), StockMovementType.Usage, -chlorineKg, null, reason: $"Pond preparation {pond.PondCode}");
            limeUsed += limeKg;
            chlorineUsed += chlorineKg;
        }

        Receipt(lime, Packs(limeUsed, 50m));
        Receipt(chlorine, Packs(chlorineUsed, 45m));
    }

    /// <summary>A received fry delivery: PL on the hatchery's papers beside the farm's count (DEC-93), costed at ₱0.36 per PL counted.</summary>
    private FryDelivery Delivery(HatcherySource hatchery, DateOnly date, string hatcheryLot, int plAge, long plOnPapers, long plCounted, string sfsc, string notes)
    {
        var d = new FryDelivery
        {
            TenantId = _t, CreatorUserId = _ownerId, HatcheryId = hatchery.Id, HatcheryBatchNumber = hatcheryLot, DeliveryDate = date, PlAgeDays = plAge,
            PlOrdered = plOnPapers, PlReceived = plCounted, CostPhp = plCounted * FryPricePerPl,
            PlHealthCertificateNo = $"PLHC-{hatchery.ShortCode}-{date:yyMMdd}", SfscNo = sfsc, TransportMode = TransportMode.Truck,
            ReceivedAtUtc = Local(date, 5), StockingFinishedAtUtc = Local(date, 10), StockingFinishedByUserId = _ownerId, Notes = notes,
        };
        _context.FryDeliveries.Add(d);
        _context.SaveChanges();
        _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = d.Id, Status = FryDeliveryStatus.Ordered, ChangedAtUtc = Local(date.AddDays(-12), 10), Note = "Ordered by phone" });
        _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _techId, DeliveryId = d.Id, Status = FryDeliveryStatus.Received, ChangedAtUtc = Local(date, 5), Note = "Counted by hand: one bag counted, times the bags" });
        return d;
    }

    private ProductionCycle Cycle(string code, FryDelivery delivery)
    {
        var cycle = new ProductionCycle { TenantId = _t, CreatorUserId = _ownerId, CycleCode = code, Status = CycleStatus.Active, FryDeliveryId = delivery.Id };
        _context.ProductionCycles.Add(cycle);
        _context.SaveChanges();
        return cycle;
    }

    private PondBatch Stock(ProductionCycle cycle, Grow g, string letter, string certification)
    {
        var round = _context.PondPreparationRounds.Local.Where(r => r.PondId == g.Pond.Id).OrderByDescending(r => r.StartedAtUtc).First();
        var system = _context.FarmSettings.IgnoreQueryFilters().First(s => s.Id == _t).FarmingSystem;
        var band = _context.DensityBands.AsNoTracking().FirstOrDefault(b => b.FarmingSystem == system && b.ConstructionType == g.Pond.ConstructionType);
        var batch = new PondBatch
        {
            TenantId = _t, CreatorUserId = _ownerId, CycleId = cycle.Id, PondId = g.Pond.Id, PreparationRoundId = round.Id, Letter = letter, BatchCode = $"{cycle.CycleCode}-{letter}",
            Status = BatchStatus.Stocked, StockedAtUtc = Local(g.Stocking, 7, 10 + letter[0] % 5 * 10), StockingDate = g.Stocking, PondAreaM2AtStocking = g.Pond.AreaM2,
            PlCountStocked = g.Pl, DeadAtStocking = 0, AcclimationMinutes = 45, InitialSurvivalEstimatePct = 95,
            FarmingSystemAtStocking = system, ConstructionTypeAtStocking = g.Pond.ConstructionType, DensityFlag = band?.Judge(g.Pl / g.Pond.AreaM2),
            HatcheryCertificationStatusAtStocking = certification, TargetHarvestAbwG = 16m, MaxCultureDays = MaxCultureDays,
        };
        _context.PondBatches.Add(batch);
        _context.SaveChanges();
        // DEC-198: the culture plan the batch follows (the farm's: four feedings, DO and salinity daily).
        _context.BatchCulturePlans.Add(new BatchCulturePlan
        {
            TenantId = _t, CreatorUserId = _ownerId, BatchId = batch.Id, EffectiveFrom = g.Stocking, FeedingTimes = _context.FarmSettings.IgnoreQueryFilters().First(s => s.Id == _t).FeedingTimes,
            WaterScheduleJson = _context.FarmSettings.IgnoreQueryFilters().First(s => s.Id == _t).WaterScheduleJson,
        });
        return batch;
    }

    /// <summary>A harvest weighed crate by crate (DEC-80); the total is the crates' sum. Lot code per DEC-83.</summary>
    private Harvest Harvest(Grow g, int doc, int hour, HarvestType type, decimal kg, decimal abw, ContainerType container, Buyer buyer, WeighedBy weighedBy, decimal setAsideKg = 0m, Action<Harvest> details = null)
    {
        var day = g.Stocking.AddDays(doc);
        var key = (day.Year, g.Pond.LotNumber.Value);
        var n = _lotHarvests[key] = _lotHarvests.GetValueOrDefault(key) + 1;
        var crates = CrateTally(Math.Round(kg, 1) - setAsideKg, Rng(g.Salt, doc, 9), container);
        if (setAsideKg > 0)
        {
            // The last crate holds what is set aside (home use, spoiled), weighed on its own.
            crates.Add(new HarvestCrate { TenantId = _t, CrateNo = crates.Count + 1, Kg = setAsideKg, GrossKg = container.TareKg.HasValue ? setAsideKg + container.TareKg : null, TareKg = container.TareKg, ContainerTypeId = container.Id, ContainerName = container.Name });
        }
        var h = new Harvest
        {
            TenantId = _t, CreatorUserId = _techId, BatchId = g.Batch.Id, HarvestedAtUtc = Local(day, hour), HarvestType = type,
            LotCode = HarvestLotCoder.Format(day.Year, _lotPlace.Area, _lotPlace.Place, _lotPlace.Farm, g.Pond.LotNumber.Value, n),
            AbwG = abw, AbwSampleWeightG = abw * 200m, AbwSamplePieces = 200, DeadAtHarvest = 20 + Rng(g.Salt, doc, 10).Next(0, 40),
            SmoothShell = true, IntactAppendages = true, NoNecrosis = true, BuyerId = buyer.Id, WeighedBy = weighedBy,
            UseHarvestAbwForBiomass = type == HarvestType.Partial,
            Crates = crates, TotalKg = crates.Sum(c => c.Kg), Boxes = crates.Count,
        };
        details?.Invoke(h);
        _context.Harvests.Add(h);
        _context.SaveChanges();
        g.Facts.Harvests.Add(HarvestFact.From(h, day));
        return h;
    }

    /// <summary>Splits the crates in weighing order: each part takes crates until it reaches its kg; the last part takes the rest.</summary>
    private static List<List<HarvestCrate>> Share(List<HarvestCrate> crates, params decimal[] targets)
    {
        var parts = new List<List<HarvestCrate>>();
        var queue = new Queue<HarvestCrate>(crates.OrderBy(c => c.CrateNo));
        foreach (var target in targets)
        {
            var part = new List<HarvestCrate>();
            while (queue.Count > 0 && part.Sum(c => c.Kg) < target)
            {
                part.Add(queue.Dequeue());
            }

            parts.Add(part);
        }

        parts.Add(queue.ToList());
        return parts;
    }

    private enum Pay { Cash, Bank, Partial, Unpaid }

    /// <summary>A sale of some of the harvest's crates, ungraded, at the Base 10 price for the harvest's ABW (DEC-141, DEC-190).</summary>
    private Sale Sell(Harvest h, Buyer buyer, DateOnly day, List<HarvestCrate> crates, Pay pay, DateOnly? paidOn = null, decimal partAmount = 0m)
    {
        if (crates.Count == 0)
        {
            return null;
        }

        var kg = crates.Sum(c => c.Kg);
        var price = SaleLine.BaseAbwPrice(Base10Price, Base10AbwG, Base10StepPerG, h.AbwG.Value);
        var credit = pay != Pay.Cash;
        var sale = new Sale
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, BuyerId = buyer.Id, SaleDate = day, DispatchReceiptNo = $"DR-{day:yyyy}-{++_saleNo:0000}",
            PaymentTerms = credit ? "Pay within 7 days" : "Cash on delivery", DueDate = credit ? day.AddDays(7) : null, Destination = buyer.Address,
            Lines = new List<SaleLine>
            {
                new()
                {
                    TenantId = _t, HarvestId = h.Id, Kg = kg, PricePerKg = price, PriceMethod = PriceMethod.BaseAbw, BasePricePerKg = Base10Price, BaseAbwG = Base10AbwG,
                    StepPerG = Base10StepPerG, PriceAbwG = h.AbwG, ReferencePricePerKg = price,
                },
            },
        };
        if (buyer.BuyerType == BuyerType.Company)
        {
            sale.Transporter = "Farm pickup truck";
            sale.DriverName = "Reteid Ajac";
            sale.PlateNo = "MAB 4521";
            sale.LoadedAtUtc = h.HarvestedAtUtc.AddHours(2);
            sale.TemperatureNote = "Ice slurry in insulated boxes, 0–2 °C";
        }

        switch (pay)
        {
            case Pay.Cash:
                sale.Payments.Add(new SalePayment { TenantId = _t, CreatorUserId = _ownerId, PaidOn = day, Amount = sale.Total, Method = "Cash" });
                break;
            case Pay.Bank:
                sale.Payments.Add(new SalePayment { TenantId = _t, CreatorUserId = _ownerId, PaidOn = paidOn ?? day, Amount = sale.Total, Method = "Bank transfer" });
                break;
            case Pay.Partial:
                sale.Payments.Add(new SalePayment { TenantId = _t, CreatorUserId = _ownerId, PaidOn = day, Amount = Math.Min(partAmount, sale.Total), Method = "Cash" });
                break;
        }

        _context.Sales.Add(sale);
        _context.SaveChanges();
        foreach (var c in crates)
        {
            c.SaleId = sale.Id;
        }

        return sale;
    }

    private void Discard(Harvest h, List<HarvestCrate> crates, DisposalReason reason, string note)
    {
        var kg = crates.Sum(c => c.Kg);
        if (kg > 0)
        {
            h.Disposals.Add(new HarvestDisposal { TenantId = _t, HarvestId = h.Id, Kg = kg, Reason = reason, Note = note });
        }
    }

    /// <summary>After the pond is emptied: drain, remove the sludge, service the paddlewheels, and leave it to dry.</summary>
    private void PostHarvest(Grow g, DateOnly harvestDay)
    {
        foreach (var (offset, activity, text) in new[]
        {
            (1, PostProductionActivity.Other, "Drained the pond after the harvest; last shrimp picked by hand."),
            (2, PostProductionActivity.SludgeRemoval, "Sludge pushed out of the pond bottom and the feeding area."),
            (2, PostProductionActivity.EquipmentMaintenance, "Paddlewheels taken out, cleaned and greased."),
            (3, PostProductionActivity.Drying, "Pond left to dry; quicklime on the wet spots."),
        })
        {
            var day = harvestDay.AddDays(offset);
            if (day > (g.Stocking == ClosedStocking ? BatchesClosed.AddDays(-1) : Yesterday))
            {
                continue;
            }

            var log = Log(g.Batch, Local(day, 8 + offset), LogType.PostProduction, text);
            _context.PostProductionDetails.Add(new PostProductionDetail { Id = log.Id, TenantId = _t, ActivityType = activity });
        }
    }

    /// <summary>Closes the batch the way Close Batch does: its final figures from the indicator formulas.</summary>
    private void CloseBatch(Grow g, DateOnly closeDay)
    {
        _context.SaveChanges();
        var batch = g.Batch;
        var ind = IndicatorCalculator.Compute(g.Facts, closeDay);
        batch.FinalAbwG = ind.FinalAbwG;
        batch.FinalFcr = ind.FinalFcr;
        batch.SurvivalRatePct = ind.SurvivalRatePct ?? 0m;
        batch.TotalHarvestKg = ind.TotalHarvestKg;
        batch.TotalFeedKg = ind.CumulativeFeedKg;
        batch.CultureDays = ind.CultureDays;
        batch.Status = BatchStatus.Closed;
        batch.ClosedAtUtc = Local(closeDay, 10);
        batch.ClosedByUserId = _ownerId;
        // Readings still out of range when the batch closed are closed with it.
        var logIds = _context.ProductionLogs.Local.Where(l => l.BatchId == batch.Id).Select(l => l.Id).ToHashSet();
        foreach (var m in _context.WaterQualityMeasurements.Local.Where(m => logIds.Contains(m.LogId) && m.IsOutOfRange))
        {
            m.ResolvedAtUtc ??= batch.ClosedAtUtc;
            m.ResolvedByUserId ??= _ownerId;
        }

        _context.SaveChanges();
    }

    /// <summary>
    /// Who looks after each batch (DEC-127): Reteid had the closed cycle and has EP-01 and EP-02; Jun has EP-03 and covers
    /// EP-01 on Reteid's days off until two days from now.
    /// </summary>
    private void SeedFarm1Technicians(List<Grow> closed, List<Grow> running, List<Grow> early)
    {
        foreach (var g in closed.Concat(running))
        {
            _context.BatchTechnicians.Add(new BatchTechnician { TenantId = _t, BatchId = g.Batch.Id, UserId = _techId });
        }

        foreach (var g in early)
        {
            _context.BatchTechnicians.Add(new BatchTechnician { TenantId = _t, BatchId = g.Batch.Id, UserId = _tech2Id });
        }

        var ep01 = running.First().Batch;
        ep01.CoverUserId = _tech2Id;
        ep01.CoverUntil = _today.AddDays(2);
        _context.SaveChanges();
    }

    /// <summary>
    /// Deliveries at the other steps (DEC-131): fry ordered for EP-02's next cycle, and fry refused at the gate from the
    /// hatchery whose accreditation is pending.
    /// </summary>
    private void SeedFarm1Deliveries(HatcherySource sna, HatcherySource pending)
    {
        var order = new FryDelivery { TenantId = _t, CreatorUserId = _ownerId, HatcheryId = sna.Id, DeliveryDate = _today.AddDays(16), PlAgeDays = 12, PlOrdered = 127_500, CostPhp = 127_500 * FryPricePerPl, Notes = "For EP-02 after drying and preparation." };
        var refused = new FryDelivery { TenantId = _t, CreatorUserId = _ownerId, HatcheryId = pending.Id, DeliveryDate = new DateOnly(2026, 11, 7), PlAgeDays = 9, PlOrdered = 96_000, CostPhp = 96_000 * 0.32m, Notes = "Offered for EP-03 at ₱0.32 per PL." };
        _context.FryDeliveries.AddRange(order, refused);
        _context.SaveChanges();
        _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = order.Id, Status = FryDeliveryStatus.Ordered, ChangedAtUtc = Local(Yesterday, 10), Note = "Order recorded" });
        _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = refused.Id, Status = FryDeliveryStatus.Ordered, ChangedAtUtc = Local(new DateOnly(2026, 10, 30), 10), Note = "Order recorded" });
        _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _techId, DeliveryId = refused.Id, Status = FryDeliveryStatus.Rejected, ChangedAtUtc = Local(new DateOnly(2026, 11, 7), 5), Note = "PL9, below the farm's PL10 minimum, and weak in the stress test; hatchery's BFAR accreditation still pending" });
        _context.SaveChanges();
    }

    /// <summary>The farm's documents (sample numbers), Documents page (DEC-176): one expired, one expiring within the alert period.</summary>
    private void SeedFarm1Documents()
    {
        Document("BFAR Fishpond / Aquafarm Registration", "BFAR-R12-FP-SAMPLE-0107", new DateOnly(2025, 11, 20), new DateOnly(2028, 11, 19));
        Document("BFAR Shrimp Grow-out Farm Certification (GAqP)", "BFAR-GAQP-SAMPLE-0031", new DateOnly(2025, 12, 10), new DateOnly(2028, 12, 9));
        Document("Mayor's / Business Permit", "BP-SAMPLE-2026-1184", new DateOnly(2026, 1, 15), _today.AddDays(18)); // expiring soon
        Document("Barangay Business Clearance", "BBC-SAMPLE-2026-0412", new DateOnly(2025, 12, 1), _today.AddDays(-6)); // expired: renewal filed
        Document("Environmental Compliance Certificate (ECC)", "ECC-R12-SAMPLE-2025-0219", new DateOnly(2025, 10, 30), null);
        Document("BIR Certificate of Registration (Form 2303)", "BIR-SAMPLE-412-778-905", new DateOnly(2025, 10, 5), null);
        _context.SaveChanges();
    }

    private void Document(string preset, string number, DateOnly issued, DateOnly? expires)
    {
        var p = _context.DocumentPresets.IgnoreQueryFilters().Where(x => x.TenantId == _t).AsEnumerable().First(x => x.Name == preset);
        _context.ComplianceDocuments.Add(new ComplianceDocument
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, CategoryId = p.CategoryId, PresetId = p.Id, Title = p.Name, DocumentNumber = number,
            IssuingAgency = p.DefaultIssuingAgency, IssueDate = issued, ExpiryDate = expires,
        });
    }
}
