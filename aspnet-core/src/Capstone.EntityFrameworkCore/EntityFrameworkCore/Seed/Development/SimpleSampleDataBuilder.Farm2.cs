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
/// 2,500 m², four paddlewheels each), semi-intensive at 50 PL/m² (within the PNS/BAFS 197 band of 40 to 60). Both were
/// stocked 12 Oct 2026 with 125,000 PL each from one Sto. Niño delivery and are logged to yesterday: feed broadcast for
/// the first two weeks, then four feeding trays checked at every feeding. The farm sells at one price, Base-10. It has
/// no customer, no harvest container and no third pond yet: the demo adds them live
/// (docs/demo-walkthrough-sarangani-aqualand.md).
/// </summary>
public partial class SimpleSampleDataBuilder
{
    private static readonly DateOnly Farm2Stocking = new(2026, 10, 12);

    /// <summary>PL per pond: 50 PL/m² on 2,500 m², the middle of the semi-intensive band.</summary>
    private const long Farm2PlPerPond = 125_000;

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

        var profile = _context.FarmProfiles.IgnoreQueryFilters().First(p => p.Id == _t);
        var settings = _context.FarmSettings.IgnoreQueryFilters().First(s => s.Id == _t);
        profile.PostalCode = "9516";
        profile.ContactName = "Haraf Ilusyam";
        profile.ContactPhone = "0918 000 2222";
        profile.TotalAreaHectares = 1.00m;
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

        var sna = Hatchery("Sto. Niño Aquaculture Corporation (larval rearing facility)", "SNA", "Brgy. Tuyan, Malapatan, Sarangani Province", "HA02-R12SAR-02092013-RNW101725");
        AddAccreditation(sna, "HA02-R12SAR-02092013-RNW101725", new DateOnly(2028, 10, 17));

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

        // ---- Pond preparation (DEC-201): dried and tilled, dolomite, filled, chlorinated, probiotic; charged at stocking ----
        var stocking = Farm2Stocking;
        var chlorineLot = NewLot(chlorine, "CL-260920", 140m, stocking.AddDays(-20), "Aqua vet supply, GenSan", 720);
        var probioticLot = NewLot(probiotic, "PB-261001", 1180m, stocking.AddDays(-11), "AquaBac distributor, GenSan");
        var dolomiteLot = NewLot(dolomite, "DL-260918", 8m, stocking.AddDays(-24), "Agri supply, Alabel", 720);
        var rounds = new Dictionary<Guid, (PondPreparationRound Round, List<PondPreparationEntry> Apps)>();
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
            rounds[pond.Id] = (round, new List<PondPreparationEntry> { app1, app2, app3 });
        }

        Receipt(chlorineLot, 90m);

        // 250,000 PL counted, as on the papers; all stocked, 125,000 per pond (50 PL/m²). Fry cost ₱90,000.
        var delivery = Delivery(sna, stocking, "DR-SNA-1012", 15, plOnPapers: 250_000, plCounted: 250_000, "SFSC-2026-SNA-1012",
            "Collected from the hatchery in Brgy. Tuyan, Malapatan, 20 minutes away; oxygenated bags.");
        var cycle = Cycle("2026-10-SNA-01", delivery);
        var lastDoc = Math.Clamp(Yesterday.DayNumber - stocking.DayNumber, 0, MaxCultureDays - 1);
        if (lastDoc < 1)
        {
            return;
        }

        var feed = FeedCodes.Select((f, s) =>
        {
            var date = stocking.AddDays(Math.Min(f.FromDoc - 3, lastDoc));
            return Stock(NewLot(feeds[s], $"{f.Code}-{date:yyMMdd}", f.CostPerKg, date, FeedDealer));
        }).ToArray();

        // Open earthen ponds: rain days, survival 0.80, 22 g at DOC 88, FCR 1.35; broadcast to DOC 14, four trays from DOC 15.
        var grows = ponds.Select((pond, i) => new Grow
        {
            Pond = pond, Pl = Farm2PlPerPond, Stocking = stocking, EndDoc = 88, LastDoc = Math.Min(lastDoc, 88), Survival = 0.80m - i * 0.02m, FinalAbw = 22m - i * 0.4m,
            Fcr = 1.35m + i * 0.04m, Wet = true, Salt = 400 + i,
            RainDocs = new[] { 18, 37, 38, 52 }, ExtraFeedDocs = new[] { 32 + i },
            MoltDocs = new[] { 26 + i, 48 + i }, Feed = feed, Probiotic = probioticLot, Dolomite = dolomiteLot,
        }).ToList();
        foreach (var (g, i) in grows.Select((g, i) => (g, i)))
        {
            g.Batch = Stock(cycle, g, ((char)('A' + i)).ToString(), sna, targetAbwG: 18m);
            ChargePrepToBatch(rounds[g.Pond.Id].Apps, g.Batch.Id);
            if (lastDoc >= 15)
            {
                AddGrowOutPlanUpdate(g.Batch, stocking.AddDays(15));
            }

            LogDays(g);
            _context.BatchTechnicians.Add(new BatchTechnician { TenantId = _t, BatchId = g.Batch.Id, UserId = _techId });
        }

        Save();
        foreach (var (fs, s) in feed.Select((f, s) => (f, s)))
        {
            var lot = fs.Lots[0].Lot;
            var used = fs.Used.GetValueOrDefault(lot.Id);
            if (used > 0)
            {
                Receipt(lot, Packs(used, FeedCodes[s].Pack) + FeedCodes[s].Pack * 2);
            }
            else
            {
                _context.InventoryLots.Remove(lot);
            }
        }

        Receipt(probioticLot, Packs(-Balance(probioticLot), 1m) + 5m);
        Receipt(dolomiteLot, Packs(-Balance(dolomiteLot), 50m) + 100m);
        ResolveWaterAlerts();
        _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.CycleCode, Scope = "2026-10-SNA", NextValue = 2 });
        Save();
    }
}
