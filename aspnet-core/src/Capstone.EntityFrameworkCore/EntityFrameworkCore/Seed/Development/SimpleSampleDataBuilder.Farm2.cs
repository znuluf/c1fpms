using Capstone.Authorization.Roles;
using Capstone.Farms;
using Capstone.Harvests;
using Capstone.Inventory;
using Capstone.Ponds;
using Capstone.Production;
using Capstone.ReferenceData;
using Capstone.EntityFrameworkCore.Seed.Farms;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using Capstone.Domain;

namespace Capstone.EntityFrameworkCore.Seed.Development;

/// <summary>
/// Farm 2, Sarangani Aqualand (tenant <c>sarangani-aqualand</c>), Brgy. Lun Padidu, Malapatan, Sarangani (DEC-201):
/// one Owner (Haraf Ilusyam), one Technician (Yam Suli) and two round concrete grow-out tanks (314 m², 20 m across),
/// super-intensive at 250 PL/m² with root blowers and diffusers. One cycle, stocked 12 Oct 2026, logged to yesterday.
/// PNS/BAFS 197 has no super-intensive band, so the densities are not judged until the farm sets its own (DEC-124).
/// </summary>
public partial class SimpleSampleDataBuilder
{
    private static readonly DateOnly Farm2Stocking = new(2026, 10, 12);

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
        (_saleNo, _pondLotNo) = (0, 0);
        _lotHarvests.Clear();
        _parameters = _context.ParameterDefinitions.AsNoTracking().ToDictionary(p => p.Id);

        var profile = _context.FarmProfiles.IgnoreQueryFilters().First(p => p.Id == _t);
        var settings = _context.FarmSettings.IgnoreQueryFilters().First(s => s.Id == _t);
        profile.PostalCode = "9516";
        profile.ContactName = "Haraf Ilusyam";
        profile.ContactPhone = "0918 000 2222";
        profile.TotalAreaHectares = 0.15m;
        profile.FarmingSystem = FarmingSystem.SuperIntensive;
        profile.WaterQualityDaily = true;
        settings.FarmingSystem = FarmingSystem.SuperIntensive;
        settings.FeedingTimes = FeedingSchedule.DefaultTimes;
        settings.WaterScheduleJson = DailyDoAndSalinity;
        settings.UnsoldFollowUpDays = 7;
        settings.DefaultHarvestTargetAbwG = 18m;
        settings.DefaultMaxCultureDays = MaxCultureDays;
        // Harvest lot code identity (DEC-83): Sarangani (1), Malapatan (06), the first farm there (01).
        _lotPlace = (LotPlaces.SaranganiArea, 6, 1);
        (profile.LotAreaCode, profile.LotPlaceCode, profile.LotFarmNumber) = _lotPlace;
        _context.SaveChanges();

        Document("BFAR Fishpond / Aquafarm Registration", "BFAR-R12-FP-SAMPLE-0244", new DateOnly(2026, 3, 2), new DateOnly(2029, 3, 1));
        Document("Mayor's / Business Permit", "BP-MLP-SAMPLE-2026-0311", new DateOnly(2026, 1, 20), new DateOnly(2026, 12, 31));
        _context.SaveChanges();

        // ---- Two round concrete tanks, epoxy-coated, under shade net ----
        var prefix = new PondNamePrefix { TenantId = _t, Name = "Concrete Tank", ShortCode = "CT", SortOrder = 10, IsActive = true };
        _context.PondNamePrefixes.Add(prefix);
        _context.SaveChanges();
        const string blowers = "Root blower 3 hp with diffuser rings; oxygen cone on standby";
        var tanks = new[]
        {
            AddPond(prefix, 1, 0m, 0m, PondConstructionType.Concrete, 314m, blowers),
            AddPond(prefix, 2, 0m, 0m, PondConstructionType.Concrete, 314m, blowers),
        };

        var sna = Hatchery("Sto. Niño Aquaculture Corporation (larval rearing facility)", "SNA", "Brgy. Tuyan, Malapatan, Sarangani Province", "HA02-R12SAR-02092013-RNW101725", new DateOnly(2025, 10, 17), new DateOnly(2028, 10, 17));
        var feeds = FeedCodes.Select((f, i) => new InventoryItem
        {
            TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.Feed, Brand = f.Brand, ProductName = f.Product, Code = f.Code, FeedType = f.Type,
            Unit = "kg", PackSize = f.Pack, PackLabel = f.PackLabel, ReorderLevel = i >= 4 ? f.Pack * 2 : null,
        }).ToArray();
        var probiotic = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Probiotic", Brand = "AquaBac", ProductName = "Bacillus probiotic", Code = "PB", Unit = "kg", ReorderLevel = 2, PackSize = 1m, PackLabel = "pack" };
        var bicarbonate = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Mineral", Brand = "Local", ProductName = "Sodium bicarbonate", Code = "SB", Unit = "kg", ReorderLevel = 25, PackSize = 25m, PackLabel = "bag" };
        var chlorine = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Disinfectant", Brand = "Local", ProductName = "Calcium hypochlorite 70%", Code = "CL", Unit = "kg", ActiveIngredient = "Calcium hypochlorite", PackSize = 45m, PackLabel = "drum" };
        _context.InventoryItems.AddRange(feeds);
        _context.InventoryItems.AddRange(probiotic, bicarbonate, chlorine);
        _context.SaveChanges();

        // ---- Tank preparation: wash, check the coating, chlorinate, fill, condition ----
        var stocking = Farm2Stocking;
        var chlorineLot = NewLot(chlorine, "CL-260920", 140m, stocking.AddDays(-20), "Aqua vet supply, GenSan", 720);
        foreach (var tank in tanks)
        {
            var round = new PondPreparationRound
            {
                TenantId = _t, CreatorUserId = _techId, PondId = tank.Id, StartedAtUtc = Local(stocking.AddDays(-21), 7),
                PreparedAtUtc = Local(stocking.AddDays(-2), 15), PreparedByUserId = _techId, UsedAtUtc = Local(stocking, 7),
            };
            _context.PondPreparationRounds.Add(round);
            _context.SaveChanges();
            foreach (var (offset, text) in new[]
            {
                (0, "Drained; walls and floor pressure-washed; epoxy coating checked, two cracks sealed."),
                (5, "Disinfected with calcium hypochlorite at 30 ppm; rinsed after two days."),
                (9, "Filled with filtered seawater mixed with well water to 22 ppt; pH 8.0 after flushing."),
                (14, "Molasses and probiotic added to start the biofloc; blowers on."),
            })
            {
                _context.PondPreparationEntries.Add(new PondPreparationEntry { TenantId = _t, CreatorUserId = _techId, RoundId = round.Id, ObservedAtUtc = Local(stocking.AddDays(-21 + offset), 9), Description = text });
            }

            Move(chlorineLot, Local(stocking.AddDays(-16), 9), StockMovementType.Usage, -14m, null, reason: $"Tank preparation {tank.PondCode}");
        }

        Receipt(chlorineLot, 45m);

        // 157,000 counted against 155,000 on the papers; all stocked, 78,500 per tank (250 PL/m²).
        var delivery = Delivery(sna, stocking, "26-1-06-01-04-11", 15, plOnPapers: 155_000, plCounted: 157_000, "SFSC-2026-SNA-1012",
            "Collected from the hatchery in Brgy. Tuyan, Malapatan, 20 minutes away; oxygenated bags.");
        var cycle = Cycle("2026-10-SNA-01", delivery);
        var accreditation = _context.HatcheryCertificates.Local.First(c => c.HatcheryId == sna.Id);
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
        var probioticLot = NewLot(probiotic, "PB-261008", 1180m, stocking.AddDays(-4), "AquaBac distributor, GenSan");
        var bicarbonateLot = NewLot(bicarbonate, "SB-261028", 48m, stocking.AddDays(16), "Agri supply, Alabel");

        // Covered tanks: no rain days and steadier water; survival 0.85, 18 g at DOC 90, FCR 1.30.
        var grows = tanks.Select((tank, i) => new Grow
        {
            Pond = tank, Pl = 78_500, Stocking = stocking, EndDoc = 90, LastDoc = lastDoc, Survival = 0.85m, FinalAbw = 18m, Fcr = 1.30m, Wet = false, Salt = 400 + i,
            MoltDocs = new[] { 26 + i, 48 + i }, Feed = feed, Probiotic = probioticLot, Dolomite = bicarbonateLot,
        }).ToList();
        foreach (var (g, i) in grows.Select((g, i) => (g, i)))
        {
            g.Batch = Stock(cycle, g, ((char)('A' + i)).ToString(), sna.DescribeCertification(accreditation, null, stocking));
            g.Batch.TargetHarvestAbwG = 18m;
            LogDays(g);
            _context.BatchTechnicians.Add(new BatchTechnician { TenantId = _t, BatchId = g.Batch.Id, UserId = _techId });
        }

        _context.SaveChanges();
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
        Receipt(bicarbonateLot, Packs(-Balance(bicarbonateLot), 25m) + 50m);
        ResolveWaterAlerts();
        _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.CycleCode, Scope = "2026-10-SNA", NextValue = 2 });
        _context.SaveChanges();
    }
}
