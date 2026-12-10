using Capstone.Authorization.Roles;
using Capstone.Domain;
using Capstone.EntityFrameworkCore.Seed.Farms;
using Capstone.Farms;
using Capstone.Harvests;
using Capstone.Inventory;
using Capstone.Ponds;
using Capstone.Production;
using Capstone.ReferenceData;
using Capstone.Resources;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;

namespace Capstone.EntityFrameworkCore.Seed.Development;

/// <summary>
/// Farm 2, Sarangani Aqualand (tenant <c>sarangani-aqualand</c>), Brgy. Lun Padidu, Malapatan, Sarangani (DEC-218):
/// one Owner (Haraf Ilusyam), one Technician (Yam Suli) and two earthen grow-out ponds, EP-01 and EP-02 (50 m × 50 m,
/// 2,500 m², four paddlewheels each), semi-intensive at 50 PL/m² (125,000 PL per pond, inside the PNS/BAFS 197 band of
/// 40 to 60). Feed is broadcast for two weeks, then checked on four trays. The farm sells at one price, Base-10, to one
/// customer, Sarangani Cold Storage, and weighs its harvests in its own Crate 20 kg.
/// <list type="bullet">
/// <item>A finished crop, stocked 224 days before the seed: both ponds harvested at market size (Total), sold, paid,
/// batches and cycle closed.</item>
/// <item>The running crop, stocked 84 days before the seed and logged to yesterday: EP-02 harvested at DOC 80, sold, paid
/// and closed; EP-01 at about 21 g, sampled yesterday and ready for the demo's Final harvest
/// (docs/demo-walkthrough-sarangani-aqualand.md). Closing EP-01 in the demo lets the cycle be closed.</item>
/// </list>
/// The dates count back from the day the sample is built, so EP-01 is ready whenever the databases are rebuilt.
/// </summary>
public partial class SimpleSampleDataBuilder
{
    /// <summary>EP-01's DOC on the day the sample is built: about 21 g, past the 18 g target.</summary>
    private const int Farm2RunningDoc = 84;

    /// <summary>Days between the finished crop's stocking and the running crop's.</summary>
    private const int Farm2CropGap = 140;

    /// <summary>PL per pond: 50 PL/m² on 2,500 m², the middle of the semi-intensive band.</summary>
    private const long Farm2PlPerPond = 125_000;

    private sealed record Farm2Stocks(InventoryItem[] Feeds, InventoryItem Chlorine, InventoryItem Probiotic, InventoryItem Dolomite);

    private void CreateFarm2()
    {
        var farms = new FarmSeedBuilder(_context);
        var pw = SeedOptions.DevelopmentPassword;
        var farm = farms.EnsureFarm(Farm2Code, "Sarangani Aqualand", "Purok 5", "Malapatan", "Sarangani", "Lun Padidu");
        var owner = farms.EnsureUser(farm.Id, "hilusyam", "Haraf", "Ilusyam", StaticRoleNames.Tenants.FarmOwner, pw);
        var tech = farms.EnsureUser(farm.Id, "ysuli", "Yam", "Suli", StaticRoleNames.Tenants.FarmTechnician, pw);
        if (_context.Ponds.IgnoreQueryFilters().Any(p => p.TenantId == farm.Id))
        {
            return;
        }

        (_t, _ownerId, _techId, _tech2Id) = (farm.Id, owner.Id, tech.Id, tech.Id);
        _pondLotNo = 0;
        _saleNos.Clear();
        _lotHarvests.Clear();
        _parameters = _context.ParameterDefinitions.AsNoTracking().ToDictionary(p => p.Id);

        var runStocking = _today.AddDays(-Farm2RunningDoc);
        var oldStocking = runStocking.AddDays(-Farm2CropGap);

        var profile = _context.FarmProfiles.IgnoreQueryFilters().First(p => p.Id == _t);
        var settings = _context.FarmSettings.IgnoreQueryFilters().First(s => s.Id == _t);
        profile.PostalCode = "9516";
        profile.ContactName = "Haraf Ilusyam";
        profile.ContactPhone = "0918 000 2222";
        profile.TotalAreaHectares = 1.00m;
        profile.StandardsReviewedAtUtc = Local(oldStocking.AddDays(-40), 9);
        settings.FarmingSystem = FarmingSystem.SemiIntensive;
        settings.FeedingTimes = FeedingSchedule.DefaultTimes;
        settings.TrayCheckEveryFeeding = false; // broadcast DOC 1–14; each batch's plan turns trays on at DOC 15
        settings.WaterScheduleJson = DailyDoAndSalinity;
        settings.UnsoldFollowUpDays = 7;
        settings.DefaultHarvestTargetAbwG = 18m;
        settings.DefaultMaxCultureDays = MaxCultureDays;
        // Base-10 only (docs/demo-walkthrough-sarangani-aqualand.md).
        settings.BaseGramsPricesJson = JsonSerializer.Serialize(new object[]
        {
            new { Id = Guid.NewGuid(), Name = (string)null, BasePricePerKg = Base10Price, BaseGrams = Base10Grams, StepPerG = Base10StepPerG, IsActive = true },
        });
        // Feed types and the pond stock the farm uses; the demo adds "Lime" for agricultural lime.
        settings.InventoryItemTypesJson = JsonSerializer.Serialize(new[]
        {
            new { Category = (int)InventoryCategory.Feed, Name = "Fry mash" },
            new { Category = (int)InventoryCategory.Feed, Name = "Starter" },
            new { Category = (int)InventoryCategory.Feed, Name = "Grower" },
            new { Category = (int)InventoryCategory.Feed, Name = "Finisher" },
            new { Category = (int)InventoryCategory.PondStock, Name = "Probiotic" },
            new { Category = (int)InventoryCategory.PondStock, Name = "Mineral" },
            new { Category = (int)InventoryCategory.PondStock, Name = "Disinfectant" },
        });
        // Harvest lot code identity (DEC-83): Sarangani (1), Malapatan (06), the first farm there (01).
        _lotPlace = (LotPlaces.SaranganiArea, 6, 1);
        (profile.LotAreaCode, profile.LotPlaceCode, profile.LotFarmNumber) = _lotPlace;
        Save();

        Document("BFAR Fishpond / Aquafarm Registration", "BFAR-R12-FP-SAMPLE-0244", new DateOnly(2026, 3, 2), new DateOnly(2029, 3, 1));
        Document("BFAR Shrimp Grow-out Farm Certification (GAqP)", "BFAR-GAQP-SAMPLE-0088", new DateOnly(2026, 3, 15), new DateOnly(2029, 3, 14), showOnPrintouts: true);
        Document("Mayor's / Business Permit", "BP-MLP-SAMPLE-2026-0311", new DateOnly(2026, 1, 20), new DateOnly(2026, 12, 31));
        Save();

        // ---- Two earthen ponds, 50 m × 50 m, built 2024 ----
        var prefix = _context.PondNamePrefixes.IgnoreQueryFilters().First(x => x.TenantId == _t && x.ShortCode == "EP");
        var ponds = new[]
        {
            AddPond(prefix, 1, 50m, 50m, PondConstructionType.Earthen, new DateOnly(2024, 6, 10)), // 2,500 m²
            AddPond(prefix, 2, 50m, 50m, PondConstructionType.Earthen, new DateOnly(2024, 6, 10)), // 2,500 m²
        };

        var sna = Hatchery("Sto. Niño Aquaculture Corporation (larval rearing facility)", "SNA", "Brgy. Tuyan, Malapatan, Sarangani Province", "HA02-R12SAR-02092013-RNW101725", "0917 000 2002");
        AddAccreditation(sna, "HA02-R12SAR-02092013-RNW101725", new DateOnly(2028, 10, 17));

        // The farm's one customer and its own crates; the demo adds a second customer and a 25 kg crate.
        var coldStorage = new Customer { TenantId = _t, CreatorUserId = _ownerId, CustomerType = CustomerType.Company, Name = "Sarangani Cold Storage & Marine Corp. (sample)", ContactPerson = "D. Manansala", Phone = "0917 880 3400", Address = "Alabel, Sarangani Province" };
        _context.Customers.Add(coldStorage);
        var crate = new ContainerType { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, Name = "Crate 20 kg", Kind = "Crate", NominalKg = 20m, TareKg = 1.6m, SortOrder = 1 };
        _context.ContainerTypes.Add(crate);

        var feeds = FeedCodes.Select((f, i) => new InventoryItem
        {
            TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.Feed, Brand = f.Brand, ProductName = f.Product, Code = f.Code, FeedType = f.Type,
            Unit = "kg", PackSize = f.Pack, PackLabel = f.PackLabel, ReorderLevel = i >= 4 ? f.Pack * 2 : null,
        }).ToArray();
        var probiotic = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Probiotic", Brand = "AquaBac", ProductName = "Bacillus probiotic", Code = "PB", Unit = "kg", ReorderLevel = 2, PackSize = 1m, PackLabel = "pack" };
        var dolomite = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Mineral", Brand = "Local", ProductName = "Dolomite", Code = "DL", Unit = "kg", ReorderLevel = 50, PackSize = 50m, PackLabel = "bag" };
        var chlorine = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Disinfectant", Brand = "Local", ProductName = "Calcium hypochlorite 70%", Code = "CL", Unit = "kg", PackSize = 45m, PackLabel = "drum" };
        _context.InventoryItems.AddRange(feeds);
        _context.InventoryItems.AddRange(probiotic, dolomite, chlorine);
        Save();
        var stocks = new Farm2Stocks(feeds, chlorine, probiotic, dolomite);

        var cycleCodes = new List<string>
        {
            SeedFarm2Crop(ponds, sna, stocks, coldStorage, crate, oldStocking, running: false, saltBase: 300),
            SeedFarm2Crop(ponds, sna, stocks, coldStorage, crate, runStocking, running: true, saltBase: 400),
        };

        ResolveWaterAlerts();
        foreach (var scope in cycleCodes.Select(c => c[..^3]).Distinct())
        {
            _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.CycleCode, Scope = scope, NextValue = 2 });
        }

        foreach (var (year, lastNo) in _saleNos)
        {
            _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.DispatchReceipt, Scope = year.ToString(), NextValue = lastNo + 1 });
        }

        var years = _lotHarvests.Keys.Select(k => k.Year).Append(_today.Year).Distinct().ToList();
        foreach (var pond in ponds)
        {
            foreach (var year in years)
            {
                var used = _lotHarvests.GetValueOrDefault((year, pond.LotNumber.Value));
                _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.HarvestLot, Scope = $"P{pond.LotNumber}-{year}", NextValue = used + 1 });
            }
        }

        Save();
    }

    /// <summary>
    /// One semi-intensive crop in both ponds from one Sto. Niño delivery. A finished crop is harvested Total at market size,
    /// sold to the cold storage at Base-10, paid, closed; the running crop has EP-02 harvested and closed and EP-01 ready.
    /// Returns the cycle code.
    /// </summary>
    private string SeedFarm2Crop(Pond[] ponds, HatcherySource sna, Farm2Stocks stocks, Customer customer, ContainerType crate,
        DateOnly stocking, bool running, int saltBase)
    {
        // ---- Pond preparation (DEC-201): dried and tilled, dolomite, filled, chlorinated, probiotic; charged at stocking ----
        var chlorineLot = NewLot(stocks.Chlorine, $"CL-{stocking.AddDays(-20):yyMMdd}", 140m, stocking.AddDays(-20), "Aqua vet supply, GenSan", 720);
        var probioticLot = NewLot(stocks.Probiotic, $"PB-{stocking.AddDays(-11):yyMMdd}", 1180m, stocking.AddDays(-11), "AquaBac distributor, GenSan");
        var dolomiteLot = NewLot(stocks.Dolomite, $"DL-{stocking.AddDays(-24):yyMMdd}", 8m, stocking.AddDays(-24), "Agri supply, Alabel", 720);
        var prep = new Dictionary<Guid, List<PondPreparationEntry>>();
        foreach (var pond in ponds)
        {
            var round = new PondPreparationRound
            {
                TenantId = _t, CreatorUserId = _techId, PondId = pond.Id, StartedAtUtc = Local(stocking.AddDays(-23), 7),
                PreparedAtUtc = Local(stocking.AddDays(-2), 15), PreparedByUserId = _techId, UsedAtUtc = Local(stocking, 7),
            };
            _context.PondPreparationRounds.Add(round);
            Save();
            PrepWork(round, Local(stocking.AddDays(-23), 7), "Drained; sludge scraped from the feeding area; bottom sun-dried for ten days until it cracked, then tilled.");
            var app1 = PrepApply(round, null, Local(stocking.AddDays(-13), 8), "Broadcast on the dry bottom and dikes before filling; soil pH 6.8.", (dolomiteLot, 500m));
            PrepWork(round, Local(stocking.AddDays(-12), 6), "Filled to 1.2 m with seawater through 300-micron filter bags; 22 ppt.");
            var app2 = PrepApply(round, null, Local(stocking.AddDays(-10), 17), "30 ppm disinfection of the filled water; paddlewheels on after 48 hours.", (chlorineLot, 30m));
            var app3 = PrepApply(round, null, Local(stocking.AddDays(-5), 7), "Activated with molasses for the plankton bloom; water turned light green.", (probioticLot, 1m));
            prep[pond.Id] = new List<PondPreparationEntry> { app1, app2, app3 };
        }

        Receipt(chlorineLot, 90m);

        // 250,000 PL counted, as on the papers; all stocked, 125,000 per pond (50 PL/m²). Fry cost ₱90,000.
        var receiptNo = $"DR-SNA-{stocking:MMdd}";
        var delivery = Delivery(sna, stocking, receiptNo, 15, plOnPapers: 250_000, plCounted: 2 * Farm2PlPerPond, $"SFSC-{stocking:yyyy}-SNA-{stocking:MMdd}",
            "Collected from the hatchery in Brgy. Tuyan, Malapatan, 20 minutes away; oxygenated bags.");
        var cycleCode = $"{stocking:yyyy-MM}-SNA-01";
        var cycle = Cycle(cycleCode, delivery);
        var lastDoc = running ? Math.Clamp(Yesterday.DayNumber - stocking.DayNumber, 1, MaxCultureDays - 1) : MaxCultureDays;

        var feed = FeedCodes.Select((f, s) =>
        {
            var date = stocking.AddDays(Math.Min(f.FromDoc - 3, lastDoc));
            return Stock(NewLot(stocks.Feeds[s], $"{f.Code}-{date:yyMMdd}", f.CostPerKg, date, FeedDealer));
        }).ToArray();

        // Open earthen ponds, semi-intensive: survival 0.78–0.81, 21–22 g, FCR 1.33–1.40; broadcast to DOC 14, four trays from DOC 15.
        // Running crop: EP-01 at ~21 g on the build day (target 18 g), sampled yesterday; EP-02 harvested at DOC 80.
        var plans = running
            ? new[]
            {
                new Grow { EndDoc = Math.Max(88, lastDoc + 3), Survival = 0.80m, FinalAbw = 22.0m, Fcr = 1.35m, SampleBeforeHarvest = true, RainDocs = new[] { 18, 37, 38, 52 }, MoltDocs = new[] { 26, 48 }, ExtraFeedDocs = new[] { 32 } },
                new Grow { EndDoc = 80, Survival = 0.78m, FinalAbw = 21.0m, Fcr = 1.39m, RainDocs = new[] { 18, 37, 38, 52 }, MoltDocs = new[] { 27, 49 }, LowDoDocs = new[] { 45 } },
            }
            : new[]
            {
                new Grow { EndDoc = 86, Survival = 0.81m, FinalAbw = 21.8m, Fcr = 1.33m, RainDocs = new[] { 33 }, MoltDocs = new[] { 28, 50 }, ExtraFeedDocs = new[] { 36 } },
                new Grow { EndDoc = 88, Survival = 0.79m, FinalAbw = 21.4m, Fcr = 1.38m, RainDocs = new[] { 33 }, MoltDocs = new[] { 29, 53 }, LowDoDocs = new[] { 47 } },
            };

        var grows = new List<Grow>();
        for (var i = 0; i < ponds.Length; i++)
        {
            var g = plans[i];
            (g.Pond, g.Pl, g.Stocking, g.Salt, g.Wet) = (ponds[i], Farm2PlPerPond, stocking, saltBase + i, running);
            g.LastDoc = Math.Min(lastDoc, g.EndDoc);
            (g.Feed, g.Probiotic, g.Dolomite) = (feed, probioticLot, dolomiteLot);
            g.Batch = Stock(cycle, g, ((char)('A' + i)).ToString(), sna, targetAbwG: 18m);
            ChargePrepToBatch(prep[g.Pond.Id], g.Batch.Id);
            if (g.LastDoc >= 15)
            {
                AddGrowOutPlanUpdate(g.Batch, stocking.AddDays(15));
            }

            LogDays(g);
            _context.BatchTechnicians.Add(new BatchTechnician { TenantId = _t, BatchId = g.Batch.Id, UserId = _techId });
            grows.Add(g);
        }

        Save();

        // ---- Total harvests at market size: the crates to the cold storage at Base-10, paid by bank in 3 days; a set-aside crate for the staff ----
        var lastClose = stocking;
        foreach (var g in grows.Where(g => g.LastDoc == g.EndDoc))
        {
            var abw = Math.Round(g.FinalAbw * (1m + Noise(Rng(g.Salt, g.EndDoc, 8), 0.01m)), 1);
            var kg = ModelAlive(g, g.EndDoc) * abw / 1000m;
            var h = Harvest(g, g.EndDoc, 4, HarvestType.Total, kg, abw, crate, customer, setAsideKg: 5m + g.Salt % 4);
            var day = g.Stocking.AddDays(g.EndDoc);
            SellBase(h, customer, day, h.Crates.SkipLast(1).ToList(), Pay.Bank, Base10Price, Base10Grams, Base10StepPerG, paidOn: day.AddDays(3));
            Discard(h, new List<HarvestCrate> { h.Crates.Last() }, DisposalReason.StaffOrHomeUse, "Shared with the farm staff and the household");
            g.Batch.Status = BatchStatus.Harvested;
            var closeDay = day.AddDays(2) <= Yesterday ? day.AddDays(2) : Yesterday;
            CloseBatch(g, closeDay);
            lastClose = closeDay > lastClose ? closeDay : lastClose;
        }

        if (!running)
        {
            cycle.Status = CycleStatus.Closed;
            cycle.Outcome = CycleOutcome.Completed;
            cycle.ClosedAtUtc = Local(lastClose.AddDays(2), 11);
            cycle.ClosedByUserId = _ownerId;
        }

        Save();

        // ---- Receipts in whole packs. A finished crop's opened leftovers are written off; the running crop keeps a little on hand ----
        foreach (var (fs, s) in feed.Select((f, s) => (f, s)))
        {
            var lot = fs.Lots[0].Lot;
            var used = fs.Used.GetValueOrDefault(lot.Id);
            if (used <= 0)
            {
                _context.InventoryLots.Remove(lot);
                continue;
            }

            Receipt(lot, Packs(used, FeedCodes[s].Pack) + (running ? FeedCodes[s].Pack * 2 : 0m));
            if (!running)
            {
                WriteOffLeftover(lot, lastClose.AddDays(10));
            }
        }

        Receipt(probioticLot, Packs(-Balance(probioticLot), 1m) + (running ? 5m : 0m));
        Receipt(dolomiteLot, Packs(-Balance(dolomiteLot), 50m) + (running ? 100m : 0m));
        if (!running)
        {
            WriteOffLeftover(probioticLot, lastClose.AddDays(10));
            WriteOffLeftover(dolomiteLot, lastClose.AddDays(10));
        }

        Save();
        return cycleCode;
    }

    private void WriteOffLeftover(InventoryLot lot, DateOnly day)
    {
        var left = Balance(lot);
        if (left > 0)
        {
            Move(lot, Local(day, 15), StockMovementType.Adjustment, -left, null, reason: "Stock count after the cycle: opened packs caked, written off");
        }
    }
}
