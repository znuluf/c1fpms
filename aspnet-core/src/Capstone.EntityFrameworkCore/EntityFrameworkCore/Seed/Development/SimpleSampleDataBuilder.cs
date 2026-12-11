using Capstone.Authorization.Roles;
using Capstone.Compliance;
using Capstone.Domain;
using Capstone.EntityFrameworkCore.Seed.Farms;
using Capstone.Farms;
using Capstone.Harvests;
using Capstone.Inventory;
using Capstone.Personnel;
using Capstone.Ponds;
using Capstone.Production;
using Capstone.ReferenceData;
using Capstone.Resources;
using Capstone.Sales;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;

namespace Capstone.EntityFrameworkCore.Seed.Development;

/// <summary>
/// The capstone defense sample (Seed:SimpleSampleData=true, database FPMS_Dev), DEC-218.
/// <para>
/// Farm 1, USM Aqua GenSan (tenant <c>usm-aqua</c>), Brgy. Siguel, General Santos City: one Owner (Emes Yu), two
/// Technicians (Reteid Ajac, Al Ja) and six earthen ponds stocked at 80 to 85 PL/m² (the PNS/BAFS 197 earthen
/// intensive band, 70 to 90):
/// <list type="bullet">
/// <item>Cycles <c>2025-02-GSH-01</c> (dry) and <c>2025-08-SNA-01</c> (wet), closed under the 2022–2025 BFAR accreditations,
/// and <c>2026-02-GSH-01</c>, closed under the Oct 2025 renewal, giving Compare cycles and the Cycle report multi-cycle
/// medians (DEC-200, DEC-209).</item>
/// <item>Cycle <c>2026-09-SNA-01</c>, stocked 14 Sep 2026 and logged to yesterday: EP-01 has two partial harvests (18 g+),
/// a partial Emergency harvest with shrimp left after a power cut, and is sampled above its 18 g target (ready to harvest);
/// EP-02 had a disease Emergency harvest (~15 g, no shrimp left, withdrawal warning on lot trace) and waits in Post-harvest
/// for Close Batch.</item>
/// <item>Cycle <c>2026-11-RDX-01</c>, stocked 9 Nov 2026 in EP-03: early culture, blank SFSC, ABW-drop entry flag, open
/// dawn DO alert, and an afternoon feeding gap.</item>
/// <item>EP-04 Under maintenance after an abandoned May preparation; EP-05 Prepared and ready for "Stock a batch" from
/// today's received RDEX delivery; EP-06 Under preparation.</item>
/// </list>
/// </para>
/// <para>
/// Farm 2, Sarangani Aqualand (tenant <c>sarangani-aqualand</c>), Malapatan, Sarangani: three concrete grow-out tanks,
/// super-intensive, two in culture and one Available (see <see cref="CreateFarm2"/>).
/// </para>
/// Every number comes from the stocking numbers (PL × survival × ABW = kg; feed = FCR × kg), so harvests, survival, FCR,
/// stock and money reconcile; <c>SimpleSampleData_Tests</c> checks it. Fixed random seed: every reseed gives the same
/// numbers. Fictional people and companies; hatcheries are from BFAR's accredited list.
/// </summary>
public partial class SimpleSampleDataBuilder
{
    public const string FarmCode = "usm-aqua";
    public const string Farm2Code = "sarangani-aqualand";

    /// <summary>The fry price quoted by the partner farm: 36 centavos per PL counted on the hatchery's receipt.</summary>
    public const decimal FryPricePerPl = 0.36m;

    private static readonly DateOnly Dry2025Stocking = new(2025, 2, 3);
    private static readonly DateOnly Dry2025BatchesClosed = new(2025, 4, 29);
    private static readonly DateOnly Dry2025CycleClosed = new(2025, 4, 30);

    private static readonly DateOnly Wet2025Stocking = new(2025, 8, 11);
    private static readonly DateOnly Wet2025BatchesClosed = new(2025, 11, 8);
    private static readonly DateOnly Wet2025CycleClosed = new(2025, 11, 10);

    private static readonly DateOnly ClosedStocking = new(2026, 2, 2);
    private static readonly DateOnly BatchesClosed = new(2026, 4, 29);
    private static readonly DateOnly CycleClosed = new(2026, 4, 30);

    private static readonly DateOnly RunningStocking = new(2026, 9, 14);
    private static readonly DateOnly EarlyStocking = new(2026, 11, 9);
    private const int MaxCultureDays = 90;

    /// <summary>The farm's Base-[grams] prices (DEC-210): Base-10 (₱210 + ₱5/g) and Base-12 "Processing plant" (₱300 + ₱10/g).</summary>
    public const decimal Base10Price = 210m;
    public const decimal Base10Grams = 10m;
    public const decimal Base10StepPerG = 5m;

    public const decimal Base12Price = 300m;
    public const decimal Base12Grams = 12m;
    public const decimal Base12StepPerG = 10m;

    private readonly CapstoneDbContext _context;
    private readonly DateOnly _today;
    private int _t;
    private long _ownerId;
    private long _techId;
    private long _tech2Id;
    private Dictionary<string, ParameterDefinition> _parameters;
    private ContainerType _crate;
    private ContainerType _processorCrate;
    private ContainerType _box;
    private Customer _processor;
    private Customer _trader;
    private Customer _market;
    private Customer _viajero;
    private readonly Dictionary<int, int> _saleNos = new();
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
        var prevDetect = _context.ChangeTracker.AutoDetectChangesEnabled;
        _context.ChangeTracker.AutoDetectChangesEnabled = false;
        try
        {
            CreateFarm1();
            CreateFarm2();
        }
        finally
        {
            _context.ChangeTracker.AutoDetectChangesEnabled = prevDetect;
        }
    }

    private void Save()
    {
        _context.ChangeTracker.DetectChanges();
        _context.SaveChanges();
    }

    private static string DefaultBaseGramsPricesJson() => JsonSerializer.Serialize(new object[]
    {
        new { Id = Guid.NewGuid(), Name = (string)null, BasePricePerKg = Base10Price, BaseGrams = Base10Grams, StepPerG = Base10StepPerG, IsActive = true },
        new { Id = Guid.NewGuid(), Name = "Processing plant", BasePricePerKg = Base12Price, BaseGrams = Base12Grams, StepPerG = Base12StepPerG, IsActive = true },
    });

    private void CreateFarm1()
    {
        var farms = new FarmSeedBuilder(_context);
        var pw = SeedOptions.DevelopmentPassword;
        var farm = farms.EnsureFarm(FarmCode, "USM Aqua GenSan", "Purok 4, coastal road", "General Santos City", "South Cotabato", "Siguel");
        var owner = farms.EnsureUser(farm.Id, "emesyu", "Emes", "Yu", StaticRoleNames.Tenants.FarmOwner, pw);
        var reteid = farms.EnsureUser(farm.Id, "rajac", "Reteid", "Ajac", StaticRoleNames.Tenants.FarmTechnician, pw);
        var al = farms.EnsureUser(farm.Id, "alja", "Al", "Ja", StaticRoleNames.Tenants.FarmTechnician, pw);

        if (_context.Ponds.IgnoreQueryFilters().Any(p => p.TenantId == farm.Id))
        {
            return;
        }

        (_t, _ownerId, _techId, _tech2Id) = (farm.Id, owner.Id, reteid.Id, al.Id);
        _pondLotNo = 0;
        _saleNos.Clear();
        _lotHarvests.Clear();
        _parameters = _context.ParameterDefinitions.AsNoTracking().ToDictionary(p => p.Id);

        var profile = _context.FarmProfiles.IgnoreQueryFilters().First(p => p.Id == _t);
        var settings = _context.FarmSettings.IgnoreQueryFilters().First(s => s.Id == _t);
        profile.PostalCode = "9500";
        profile.ContactName = "Emes Yu";
        profile.ContactPhone = "0917 000 1111";
        profile.TotalAreaHectares = 1.1m;
        profile.StandardsReviewedAtUtc = Local(new DateOnly(2025, 1, 10), 9);

        // Earthen ponds at 80 to 85 PL/m² fall in the PNS/BAFS 197 Annex C earthen intensive band (70 to 90 PL/m²).
        settings.FarmingSystem = FarmingSystem.Intensive;
        settings.FeedingTimes = FeedingSchedule.DefaultTimes;
        settings.TrayCheckEveryFeeding = false; // broadcast DOC 1–14; updated to true per batch at DOC 15 when pelleted grower starts on trays
        settings.WaterScheduleJson = DailyDoAndSalinity;
        settings.UnsoldFollowUpDays = 7;
        settings.DefaultHarvestTargetAbwG = 18m;
        settings.DefaultMaxCultureDays = MaxCultureDays;
        settings.BaseGramsPricesJson = DefaultBaseGramsPricesJson();
        settings.InventoryItemTypesJson = JsonSerializer.Serialize(new[]
        {
            new { Category = (int)InventoryCategory.Feed, Name = "Fry mash" },
            new { Category = (int)InventoryCategory.Feed, Name = "Starter" },
            new { Category = (int)InventoryCategory.Feed, Name = "Grower" },
            new { Category = (int)InventoryCategory.Feed, Name = "Finisher" },
            new { Category = (int)InventoryCategory.PondStock, Name = "Probiotic" },
            new { Category = (int)InventoryCategory.PondStock, Name = "Lime" },
            new { Category = (int)InventoryCategory.PondStock, Name = "Disinfectant" },
        });
        // Harvest lot code identity (DEC-83): General Santos (0), Siguel (22), the first farm there (01).
        _lotPlace = (LotPlaces.GenSanArea, 22, 1);
        (profile.LotAreaCode, profile.LotPlaceCode, profile.LotFarmNumber) = _lotPlace;
        Save();

        SeedFarm1Documents();
        SeedFarm1People();
        SeedFarm1();
    }

    private static readonly string DailyDoAndSalinity = WaterSchedule.Write(new[]
    {
        new WaterScheduleItem { Code = ParameterCodes.DO, Times = 1, PeriodDays = 1 },
        new WaterScheduleItem { Code = ParameterCodes.Salinity, Times = 1, PeriodDays = 1 },
    });

    private static readonly string GrowOutWaterSchedule = WaterSchedule.Write(new[]
    {
        new WaterScheduleItem { Code = ParameterCodes.DO, Times = 1, PeriodDays = 1 },
        new WaterScheduleItem { Code = ParameterCodes.Salinity, Times = 1, PeriodDays = 1 },
        new WaterScheduleItem { Code = ParameterCodes.Tan, Times = 1, PeriodDays = 7 },
        new WaterScheduleItem { Code = ParameterCodes.Nitrite, Times = 1, PeriodDays = 7 },
        new WaterScheduleItem { Code = ParameterCodes.Alkalinity, Times = 1, PeriodDays = 7 },
    });

    private void SeedFarm1()
    {
        // ---- Ponds: four built Nov 2023 (EP-01..04) plus two added Oct 2026 (EP-05 Prepared, EP-06 Under preparation) ----
        var prefix = _context.PondNamePrefixes.IgnoreQueryFilters().First(x => x.TenantId == _t && x.ShortCode == "EP");
        var corePonds = new[]
        {
            AddPond(prefix, 1, 50m, 40m, PondConstructionType.Earthen, new DateOnly(2023, 11, 6)), // 2,000 m²
            AddPond(prefix, 2, 50m, 30m, PondConstructionType.Earthen, new DateOnly(2023, 11, 6)), // 1,500 m²
            AddPond(prefix, 3, 40m, 30m, PondConstructionType.Earthen, new DateOnly(2023, 11, 6)), // 1,200 m²
            AddPond(prefix, 4, 40m, 30m, PondConstructionType.Earthen, new DateOnly(2023, 11, 6)), // 1,200 m²
        };
        var ep05 = AddPond(prefix, 5, 50m, 30m, PondConstructionType.Earthen, new DateOnly(2026, 10, 12)); // 1,500 m², Prepared
        var ep06 = AddPond(prefix, 6, 40m, 30m, PondConstructionType.Earthen, new DateOnly(2026, 10, 12)); // 1,200 m², Under preparation
        var allPonds = corePonds.Append(ep05).Append(ep06).ToArray();
        var pls = new long[] { 170_000, 127_500, 96_000, 96_000 }; // 85, 85, 80 and 80 PL/m²

        // ---- Hatcheries: three BFAR-accredited P. vannamei hatcheries of Region XII, and one pending ----
        // Start with the 2022–2025 accreditations so the 2025 cycles link to the certificate in force on their stocking day (DEC-209).
        var gsh = Hatchery("Gensan Shrimp Hatchery (Charoen Pokphand Foods Philippines Corporation)", "GSH", "Brgy. Tinoto, Maasim, Sarangani Province", "HA01-R12SAR-02092013-RNW101725", "0917 000 2001");
        var sna = Hatchery("Sto. Niño Aquaculture Corporation (larval rearing facility)", "SNA", "Brgy. Tuyan, Malapatan, Sarangani Province", "HA02-R12SAR-02092013-RNW101725", "0917 000 2002");
        var rdx = Hatchery("RDEX Food International Philippines, Inc.", "RDX", "Bawing, General Santos City", "HA03-R12-GSC-080718-RNW111521", "0917 000 2003");
        AddAccreditation(gsh, "HA01-R12SAR-02092013-RNW101722", new DateOnly(2025, 10, 16));
        AddAccreditation(sna, "HA02-R12SAR-02092013-RNW101722", new DateOnly(2025, 10, 16));
        AddAccreditation(rdx, "HA03-R12-GSC-080718-RNW111521", new DateOnly(2027, 8, 15));
        var pending = new HatcherySource
        {
            TenantId = _t, CreatorUserId = _ownerId, Name = "Glan Coastal Hatchery (sample)", ShortCode = "GCH", Address = "Glan, Sarangani Province", Phone = "0917 000 2004",
            AccreditationStatus = AccreditationStatus.Pending,
        };
        _context.HatcherySources.Add(pending);
        Save();

        // ---- Customers (DEC-214): a processor, a trader, a market vendor and a viajero ----
        var acknowledged = Local(new DateOnly(2025, 2, 1), 9);
        _processor = new Customer { TenantId = _t, CreatorUserId = _ownerId, CustomerType = CustomerType.Company, Name = "Calumpang Shrimp Processing Corp. (sample)", ContactPerson = "Q. Alvarez", Phone = "0920 777 8888", Email = "purchasing@calumpang-processing.example.com", Address = "Calumpang Industrial Area, General Santos City" };
        _trader = new Customer { TenantId = _t, CreatorUserId = _ownerId, CustomerType = CustomerType.Company, Name = "Bawing Bay Seafood Trading (sample)", ContactPerson = "M. Lagura", Phone = "0918 444 2020", Email = "m.lagura@bawingbay.example.com", Address = "Purok 2, Brgy. Siguel, General Santos City" };
        _market = new Customer { TenantId = _t, CreatorUserId = _ownerId, CustomerType = CustomerType.Individual, Name = "Rosa Villanueva", Phone = "0921 999 0000", Address = "Dadiangas public market, stall 14", PrivacyNoticeAcknowledgedAtUtc = acknowledged };
        _viajero = new Customer { TenantId = _t, CreatorUserId = _ownerId, CustomerType = CustomerType.Individual, Name = "Nestor Galo", Phone = "0935 222 1414", Address = "Brgy. Labangal, General Santos City", PrivacyNoticeAcknowledgedAtUtc = acknowledged };
        _context.Customers.AddRange(_processor, _trader, _market, _viajero);
        Save();

        // Harvest containers (DEC-80, DEC-181): crates for the harvest (the farm's, 1.6 kg tare, and the processor's), and the processor's boxes it repacks into.
        _crate = new ContainerType { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, Name = "Crate 20 kg", Kind = "Crate", NominalKg = 20m, TareKg = 1.6m, SortOrder = 1 };
        _processorCrate = new ContainerType { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, Name = "Crate 25 kg – Calumpang Processing", Kind = "Crate", CustomerId = _processor.Id, NominalKg = 25m, TareKg = 1.2m, SortOrder = 2 };
        _box = new ContainerType { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, Name = "Box 10 kg – Calumpang Processing", Kind = "Box", CustomerId = _processor.Id, NominalKg = 10m, SortOrder = 3 };
        _context.ContainerTypes.AddRange(_crate, _processorCrate, _box);

        // ---- Stock items: feeds by code, and the pond stocks the farm uses ----
        var feeds = FeedCodes.Select((f, i) => new InventoryItem
        {
            TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.Feed, Brand = f.Brand, ProductName = f.Product, Code = f.Code, FeedType = f.Type,
            Unit = "kg", PackSize = f.Pack, PackLabel = f.PackLabel,
            ReorderLevel = i >= 4 ? f.Pack * 3 : null, // grow-out codes watched for reorder (60 kg on N313–N315)
        }).ToArray();
        var probiotic = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Probiotic", Brand = "AquaBac", ProductName = "Bacillus probiotic", Code = "PB", Unit = "kg", ReorderLevel = 2, PackSize = 1m, PackLabel = "pack" };
        var dolomite = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Lime", Brand = "Local", ProductName = "Dolomite lime", Code = "DL", Unit = "kg", ReorderLevel = 50, PackSize = 50m, PackLabel = "bag" };
        var aglime = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Lime", Brand = "Local", ProductName = "Agricultural lime (CaCO₃)", Code = "AL", Unit = "kg", PackSize = 50m, PackLabel = "bag" };
        var chlorine = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Disinfectant", Brand = "Local", ProductName = "Calcium hypochlorite 70%", Code = "CL", Unit = "kg", PackSize = 45m, PackLabel = "drum" };
        var iodine = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Disinfectant", Brand = "AquaGuard", ProductName = "Povidone-iodine 10%", Code = "IOD", Unit = "L", DefaultWithdrawalDays = 5, PackSize = 1m, PackLabel = "bottle" };
        _context.InventoryItems.AddRange(feeds);
        _context.InventoryItems.AddRange(probiotic, dolomite, aglime, chlorine, iodine);
        Save();
        var stock = new PondStocks(probiotic, dolomite, aglime, chlorine, iodine);

        // ---- 2025 history cycles (dry and wet), linked to the 2022–2025 accreditations ----
        var dry2025 = SeedFinishedCycle(corePonds, pls, gsh, feeds, stock, Dry2025Stocking, Dry2025BatchesClosed, Dry2025CycleClosed,
            "2025-02-GSH-01", "DR-250203", "SFSC-2025-GSH-0203", "250109", wet: false, fryUnitPrice: 0.34m, saltBase: 10);
        var wet2025 = SeedFinishedCycle(corePonds, pls, sna, feeds, stock, Wet2025Stocking, Wet2025BatchesClosed, Wet2025CycleClosed,
            "2025-08-SNA-01", "DR-250811", "SFSC-2025-SNA-0811", "250717", wet: true, fryUnitPrice: 0.35m, saltBase: 50);

        // Oct 2025 BFAR accreditation renewals take effect ahead of the 2026 cycles (DEC-209).
        AddAccreditation(gsh, "HA01-R12SAR-02092013-RNW101725", new DateOnly(2028, 10, 17));
        AddAccreditation(sna, "HA02-R12SAR-02092013-RNW101725", new DateOnly(2028, 10, 17));

        // ---- Cycle 3: 2026-02-GSH-01, closed ----
        var closed2026 = SeedFinishedCycle(corePonds, pls, gsh, feeds, stock, ClosedStocking, BatchesClosed, CycleClosed,
            "2026-02-GSH-01", "DR-260202", "SFSC-2026-GSH-0202", "260108", wet: false, fryUnitPrice: FryPricePerPl, saltBase: 100);

        // EP-04: started a May preparation round (limed), abandoned it when north dike seepage was found, now Under maintenance.
        SeedAbandonedPrepAndMaintenance(corePonds[3], stock);

        // Expired leftover fry mash pack from May (180-day shelf life expired in early Nov): visible in Inventory, excluded from feeding sheet.
        var expiredFeed = NewLot(feeds[0], "FM-260504", 185m, new DateOnly(2026, 5, 4), FeedDealer);
        Receipt(expiredFeed, 3m);

        // ---- Cycle 4: 2026-09-SNA-01, running (EP-01 near harvest, EP-02 emptied by an Emergency harvest) ----
        var running = SeedRunningCycle(corePonds, pls, sna, feeds, stock);

        // ---- Cycle 5: 2026-11-RDX-01, running in EP-03 (early culture) ----
        var early = SeedEarlyCycle(corePonds[2], rdx, feeds, stock);

        // ---- EP-05 Prepared + unstocked Received delivery (ready for "Stock a batch") and EP-06 Under preparation ----
        SeedLivePreparationAndDeliveries(ep05, ep06, rdx, sna, gsh, pending, stock);

        SeedFarm1Technicians(dry2025.Concat(wet2025).Concat(closed2026).ToList(), running, early);
        ResolveWaterAlerts();

        foreach (var code in new[] { "2025-02-GSH", "2025-08-SNA", "2026-02-GSH", "2026-09-SNA", "2026-11-RDX" })
        {
            _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.CycleCode, Scope = code, NextValue = 2 });
        }

        foreach (var (year, lastNo) in _saleNos)
        {
            _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.DispatchReceipt, Scope = year.ToString(), NextValue = lastNo + 1 });
        }

        foreach (var pond in allPonds)
        {
            foreach (var year in new[] { 2025, 2026 })
            {
                var used = _lotHarvests.GetValueOrDefault((year, pond.LotNumber.Value));
                if (used > 0 || year == 2026)
                {
                    _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.HarvestLot, Scope = $"P{pond.LotNumber}-{year}", NextValue = used + 1 });
                }
            }
        }

        Save();
    }

    private sealed record PondStocks(InventoryItem Probiotic, InventoryItem Dolomite, InventoryItem AgLime, InventoryItem Chlorine, InventoryItem Iodine);

    // ================================================================ finished cycles (2025 dry, 2025 wet, 2026 dry)

    private List<Grow> SeedFinishedCycle(Pond[] ponds, long[] pls, HatcherySource hatchery, InventoryItem[] feeds, PondStocks stock,
        DateOnly stocking, DateOnly batchesClosed, DateOnly cycleClosed, string cycleCode, string receiptNo, string sfscNo,
        string lotSuffix, bool wet, decimal fryUnitPrice, int saltBase)
    {
        var prep = PrepareRound(ponds, stocking, stock, lotSuffix);
        var delivery = Delivery(hatchery, stocking, receiptNo, wet ? 12 : 13, plOnPapers: 480_000, plCounted: pls.Sum(), sfscNo,
            wet ? "Delivered before dawn in oxygenated bags from Brgy. Tuyan, Malapatan."
                : "Picked up at the hatchery in Brgy. Tinoto, Maasim before dawn; oxygenated bags.", fryUnitPrice);
        var cycle = Cycle(cycleCode, delivery);

        var feed = FeedCodes.Select((f, s) => Stock(NewLot(feeds[s], $"{f.Code}-{stocking.AddDays(f.FromDoc - 3):yyMMdd}", f.CostPerKg, stocking.AddDays(f.FromDoc - 3), FeedDealer))).ToArray();
        var probiotic = NewLot(stock.Probiotic, $"PB-{stocking.AddDays(-5):yyMMdd}", 1150m, stocking.AddDays(-5), "AquaBac distributor, GenSan");
        var dolomite = NewLot(stock.Dolomite, $"DL-{stocking.AddDays(13):yyMMdd}", 7m, stocking.AddDays(13), "Agri supply, Bula");

        // Dry season: survival 0.77–0.83, ABW 20.2–22.0 g, FCR 1.32–1.48. Wet season: survival 0.71–0.76, ABW 19.8–21.0 g, FCR 1.46–1.58.
        var plans = wet
            ? new[]
            {
                new Grow { EndDoc = 82, Survival = 0.75m, FinalAbw = 20.6m, Fcr = 1.48m, MidHarvests = new[] { (71, 0.22m) }, RainDocs = new[] { 12, 26, 41, 58 }, MoltDocs = new[] { 29, 52 }, ExtraFeedDocs = new[] { 35 } },
                new Grow { EndDoc = 85, Survival = 0.73m, FinalAbw = 21.0m, Fcr = 1.52m, MidHarvests = new[] { (73, 0.20m) }, RainDocs = new[] { 12, 26, 41, 58 }, MoltDocs = new[] { 31, 56 }, LowDoDocs = new[] { 49 } },
                new Grow { EndDoc = 79, Survival = 0.76m, FinalAbw = 19.8m, Fcr = 1.46m, RainDocs = new[] { 12, 26, 41, 58 }, MoltDocs = new[] { 27, 50 } },
                new Grow
                {
                    EndDoc = 84, Survival = 0.71m, FinalAbw = 20.4m, Fcr = 1.58m, MidHarvests = new[] { (72, 0.20m) }, RainDocs = new[] { 12, 26, 41, 58 }, MoltDocs = new[] { 33 },
                    ClusterDoc = 46, ClusterCounts = new[] { 420, 960, 510 }, ClusterCause = MortalityCause.WaterQuality,
                    ClusterSymptoms = "Low dawn DO and gill fouling after three days of heavy rain", ClusterResponse = "Extra paddlewheels on; CW 25%; dolomite broadcast",
                },
            }
            : new[]
            {
                new Grow { EndDoc = 80, Survival = 0.81m, FinalAbw = 21.2m, Fcr = 1.36m, MidHarvests = new[] { (70, 0.25m) }, RainDocs = new[] { 33 }, MoltDocs = new[] { 28, 49 }, ExtraFeedDocs = new[] { 34, 56 } },
                new Grow { EndDoc = 84, Survival = 0.79m, FinalAbw = 22.0m, Fcr = 1.43m, MidHarvests = new[] { (72, 0.22m) }, RainDocs = new[] { 33 }, MoltDocs = new[] { 30, 55 }, LowDoDocs = new[] { 47 } },
                new Grow { EndDoc = 77, Survival = 0.83m, FinalAbw = 20.2m, Fcr = 1.32m, RainDocs = new[] { 33 }, MoltDocs = new[] { 26, 51 }, ExtraFeedDocs = new[] { 38 } },
                new Grow
                {
                    EndDoc = 83, Survival = 0.77m, FinalAbw = 21.4m, Fcr = 1.48m, MidHarvests = new[] { (73, 0.20m) }, RainDocs = new[] { 33 }, MoltDocs = new[] { 31 },
                    ClusterDoc = 52, ClusterCounts = new[] { 300, 880, 350 }, ClusterCause = MortalityCause.Disease, ClusterDisease = "Suspected white feces disease",
                    ClusterSymptoms = "White fecal strings on the water surface; empty guts", ClusterResponse = "Feed cut by half for three days; probiotic in feed; CW 20%",
                },
            };

        var grows = new List<Grow>();
        for (var i = 0; i < ponds.Length; i++)
        {
            var g = plans[i];
            (g.Pond, g.Pl, g.Stocking, g.LastDoc, g.Salt, g.Wet) = (ponds[i], pls[i], stocking, g.EndDoc, saltBase + i, wet);
            (g.Feed, g.Probiotic, g.Dolomite) = (feed, probiotic, dolomite);
            g.Batch = Stock(cycle, g, ((char)('A' + i)).ToString(), hatchery);
            ChargePrepToBatch(prep[g.Pond.Id], g.Batch.Id);
            AddGrowOutPlanUpdate(g.Batch, stocking.AddDays(15));
            LogDays(g);
            grows.Add(g);
        }

        Save();

        // ---- Harvests: partials (18–19 g) to local customers for cash, totals (20–22 g) mostly to the processor on Base-12 ----
        foreach (var g in grows)
        {
            foreach (var (midDoc, midPieces) in g.MidPieces)
            {
                var abw = Math.Max(18.0m, Math.Round(ModelAbw(g, midDoc), 1));
                var h = Harvest(g, midDoc, 4, HarvestType.Partial, midPieces * abw / 1000m, abw, _crate, _trader);
                var day = g.Stocking.AddDays(midDoc);
                var parts = Share(h.Crates, h.TotalKg * 0.40m, h.TotalKg * 0.35m);
                SellBase(h, _trader, day, parts[0], Pay.Cash, Base10Price, Base10Grams, Base10StepPerG);
                SellFixed(h, _market, day, parts[1], 360m, Pay.Cash);
                SellBase(h, _viajero, day, parts[2], Pay.Cash, Base10Price, Base10Grams, Base10StepPerG);
            }

            {
                var processorCrates = g.Pond.PondCode == "EP-03";
                var abw = Math.Max(19.5m, Math.Round(g.FinalAbw * (1m + Noise(Rng(g.Salt, g.EndDoc, 8), 0.01m)), 1));
                var kg = ModelAlive(g, g.EndDoc) * abw / 1000m;
                var h = Harvest(g, g.EndDoc, 3, HarvestType.Total, kg, abw, processorCrates ? _processorCrate : _crate, _processor, setAsideKg: 5m + g.Salt % 4);
                var day = g.Stocking.AddDays(g.EndDoc);
                var parts = Share(h.Crates.SkipLast(1).ToList(), h.TotalKg * 0.82m);
                SellBase(h, _processor, day, parts[0], g.Pond.PondCode == "EP-02" ? Pay.Bank : Pay.Cash, Base12Price, Base12Grams, Base12StepPerG,
                    paidOn: day.AddDays(3));
                SellFixed(h, _market, day, parts[1], 385m, Pay.Cash);
                Discard(h, new List<HarvestCrate> { h.Crates.Last() }, DisposalReason.StaffOrHomeUse, "Shared with the farm staff and the household");
                g.Batch.Status = BatchStatus.Harvested;
            }

            CloseBatch(g, batchesClosed);
        }

        cycle.Status = CycleStatus.Closed;
        cycle.Outcome = CycleOutcome.Completed;
        cycle.ClosedAtUtc = Local(cycleClosed, 11);
        cycle.ClosedByUserId = _ownerId;
        Save();

        // Receipts in whole packs; opened remainder sacks counted after the cycle were caked and written off.
        foreach (var lot in feed.SelectMany(f => f.Lots).Select(l => l.Lot).Append(probiotic).Append(dolomite))
        {
            var used = -Balance(lot);
            var item = _context.InventoryItems.Local.First(x => x.Id == lot.ItemId);
            Receipt(lot, Packs(used, item.PackSize ?? 1m));
            var left = Balance(lot);
            if (left > 0)
            {
                Move(lot, Local(cycleClosed.AddDays(12), 15), StockMovementType.Adjustment, -left, null, reason: "Stock count after the cycle: opened sacks caked, written off");
            }
        }

        Save();
        return grows;
    }

    // ================================================================ cycle 4: from 14 Sep 2026, running

    private List<Grow> SeedRunningCycle(Pond[] ponds, long[] pls, HatcherySource hatchery, InventoryItem[] feeds, PondStocks stock)
    {
        var stocking = RunningStocking;
        var lastDoc = Math.Clamp(Yesterday.DayNumber - stocking.DayNumber, 1, MaxCultureDays - 1);
        var prep = PrepareRound(ponds.Take(2).ToArray(), stocking, stock, "260818");

        // 301,250 counted at the farm against 300,000 on the papers (DEC-93); 2,150 dead on arrival and 1,600 weak PL discarded.
        var stocked = pls[0] + pls[1];
        var delivery = Delivery(hatchery, stocking, "DR-260914", 12, plOnPapers: 300_000, plCounted: stocked + 3_750, "SFSC-2026-SNA-0914",
            "Delivered by the hatchery truck from Brgy. Tuyan, Malapatan; oxygenated bags.");
        _context.FryDeliveryShortfalls.Add(new FryDeliveryShortfall { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = delivery.Id, Reason = ShortfallReason.DeadOnArrival, Count = 2_150, Note = "Dead in the bags on arrival (two bags warm)" });
        _context.FryDeliveryShortfalls.Add(new FryDeliveryShortfall { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = delivery.Id, Reason = ShortfallReason.Discarded, Count = 1_600, Note = "Weak PL from the stress test, not stocked" });
        var cycle = Cycle("2026-09-SNA-01", delivery);

        var feed = FeedCodes.Select((f, s) =>
        {
            var date = stocking.AddDays(f.FromDoc - 3) <= Yesterday ? stocking.AddDays(f.FromDoc - 3) : Yesterday;
            var fs = Stock(NewLot(feeds[s], $"{f.Code}-{date:yyMMdd}", f.CostPerKg, date, FeedDealer), s == FeedCodes.Length - 1 ? 600m : null);
            if (s == FeedCodes.Length - 1)
            {
                // N315 comes in two deliveries; the second will be capped just above usage so on-hand sits below the 60 kg reorder level.
                var second = stocking.AddDays(72) <= Yesterday ? stocking.AddDays(72) : Yesterday;
                fs.Lots.Add((NewLot(feeds[s], $"{f.Code}-{second:yyMMdd}-2", f.CostPerKg + 2m, second, FeedDealer), null));
            }

            return fs;
        }).ToArray();
        var probiotic = NewLot(stock.Probiotic, "PB-260905", 1180m, new DateOnly(2026, 9, 5), "AquaBac distributor, GenSan");
        var dolomite = NewLot(stock.Dolomite, "DL-261001", 7.5m, new DateOnly(2026, 10, 1), "Agri supply, Bula");

        var endDoc = Math.Max(87, lastDoc + 3);
        var powerCutDoc = Math.Max(75, lastDoc - 4);
        var midList = new List<(int Doc, decimal Share)>();
        if (lastDoc >= 70) midList.Add((70, 0.16m));
        if (lastDoc >= 74) midList.Add((74, 0.08m));
        if (lastDoc >= powerCutDoc) midList.Add((powerCutDoc, 0.06m));

        // EP-01: target 18 g, partial harvests at DOC 70 and 74, a power cut four days ago (low DO, high mortality, partial Emergency
        // harvest with shrimp left), and sampled yesterday above target so the dashboard shows it ready to harvest.
        var ep01 = new Grow
        {
            EndDoc = endDoc, Survival = 0.82m, FinalAbw = Math.Max(22.6m, Math.Round(CurveAt(endDoc) * 1.03m, 2)), Fcr = 1.38m, Wet = true,
            MidHarvests = midList.ToArray(),
            RainDocs = new[] { 9, 23, 24, 37, 51, 52, 64 }, MoltDocs = new[] { 27, 44, 60 },
            LowDoDocs = lastDoc >= 10 ? new[] { powerCutDoc } : Array.Empty<int>(),
            ExtraFeedDocs = new[] { 35, 58 }, ConfirmedFlagDoc = 42, MissingTrayDoc = Math.Max(20, lastDoc - 1),
            SampleBeforeHarvest = true,
            ClusterDoc = lastDoc >= 10 ? powerCutDoc : 0, ClusterCounts = new[] { 1_550, 620, 260 }, ClusterCause = MortalityCause.WaterQuality,
            ClusterSymptoms = "Shrimp gasping at the pond edges at dawn after a power interruption (01:00 to 04:30)",
            ClusterResponse = "Generator and spare paddlewheel on; partial emergency harvest to lighten biomass; feed cut by half",
        };

        // EP-02: disease from DOC 59, stunted at ~14.8 g, emptied by an Emergency harvest at DOC 66.
        var ep02 = new Grow
        {
            EndDoc = 66, Survival = 0.69m, FinalAbw = 14.8m, Fcr = 1.54m, Wet = true,
            RainDocs = new[] { 9, 23, 24, 37, 51, 52, 64 }, MoltDocs = new[] { 29, 47 },
            ClusterDoc = 59, ClusterCounts = new[] { 260, 540, 1_200, 1_650, 2_100, 2_600 }, ClusterCause = MortalityCause.Disease,
            ClusterDisease = "Suspected vibriosis (AHPND not confirmed)", ClusterSymptoms = "Pale, soft shrimp at the dike; empty guts; red tails",
            ClusterResponse = "Feed cut by half; povidone-iodine disinfectant; sample sent to the BFAR lab",
        };

        var grows = new List<Grow>();
        foreach (var (g, i) in new[] { (ep01, 0), (ep02, 1) })
        {
            (g.Pond, g.Pl, g.Stocking, g.Salt) = (ponds[i], pls[i], stocking, 200 + i);
            g.LastDoc = Math.Min(lastDoc, g.EndDoc);
            (g.Feed, g.Probiotic, g.Dolomite) = (feed, probiotic, dolomite);
            g.Batch = Stock(cycle, g, ((char)('A' + i)).ToString(), hatchery);
            ChargePrepToBatch(prep[g.Pond.Id], g.Batch.Id);
            if (g.LastDoc >= 15)
            {
                AddGrowOutPlanUpdate(g.Batch, stocking.AddDays(15));
            }

            LogDays(g);
            grows.Add(g);
        }

        // Post-stocking preparation correction on EP-01 (DEC-201): 200 kg -> 300 kg agricultural lime recorded with reversal and pond history.
        CorrectPreparationAfterStocking(prep[ponds[0].Id][0], ep01.Batch, stocking.AddDays(2));

        // Mistyped DO reading on EP-01 voided by the Owner with a reason and re-entered (DEC-150), plus an afternoon high-pH reading yesterday with Action taken.
        if (ep01.LastDoc >= 10)
        {
            var mistypedAt = Local(stocking.AddDays(ep01.LastDoc - 3), 15);
            var mistyped = Readings(ep01.Batch, mistypedAt, LogType.WaterQuality, null, (ParameterCodes.DO, 0.5m));
            Readings(ep01.Batch, mistypedAt, LogType.WaterQuality, "Re-entered after voiding the mistyped reading.", (ParameterCodes.DO, 5.2m));
            Save();
            mistyped.VoidReason = "Typed 0.5 instead of 5.2";
            mistyped.IsDeleted = true;
            mistyped.DeletionTime = mistypedAt.AddHours(1);
            mistyped.DeleterUserId = _ownerId;

            var highPh = Readings(ep01.Batch, Local(stocking.AddDays(ep01.LastDoc), 15, 30), LogType.WaterQuality,
                "Afternoon pH rose above 9.0 during heavy plankton bloom.", (ParameterCodes.PH, 9.2m));
            ActionTaken(highPh, Local(stocking.AddDays(ep01.LastDoc), 16), "Exchanged 15% water and paused dolomite; recheck tomorrow afternoon.");
        }

        // EP-02's iodine disinfection at DOC 63 with a 5-day withdrawal: still running at the DOC 66 Emergency harvest, so Lot Trace warns!
        if (ep02.LastDoc >= 64)
        {
            var lot = NewLot(stock.Iodine, "IOD-261110", 650m, stocking.AddDays(57), "Aqua vet supply, GenSan", 720);
            Apply(ep02, lot, Local(stocking.AddDays(63), 10), 2m, "Rising losses, suspected vibriosis", 1.3m, "L/1,000 m²", "Diluted in a pail, broadcast over the pond", withdrawalDays: 5);
            Receipt(lot, 4m);
        }

        Save();

        // ---- EP-01 Partial #1 at DOC 70 (~18.7 g): Base-12 part-paid (overdue), market cash, viajero unpaid (overdue), voided duplicate, staff crate ----
        if (ep01.LastDoc >= 70)
        {
            var abw = Math.Max(18.0m, Math.Round(ModelAbw(ep01, 70), 1));
            var pieces = MidPiecesOn(ep01, 70);
            var h = Harvest(ep01, 70, 4, HarvestType.Partial, pieces * abw / 1000m, abw, _crate, _processor, setAsideKg: 6m);
            var day = stocking.AddDays(70);
            var parts = Share(h.Crates.SkipLast(1).ToList(), h.TotalKg * 0.48m, h.TotalKg * 0.28m);
            var processorSale = SellBase(h, _processor, day, parts[0], Pay.Partial, Base12Price, Base12Grams, Base12StepPerG, partAmount: 25_000m);
            processorSale.Payments.First().Note = "Part payment on delivery; balance due in 5 days";
            processorSale.DueDate = day.AddDays(5); // overdue
            SellFixed(h, _market, day, parts[1], 365m, Pay.Cash);
            var viajeroSale = SellBase(h, _viajero, day, parts[2], Pay.Unpaid, Base10Price, Base10Grams, Base10StepPerG);
            viajeroSale.DueDate = day.AddDays(5); // overdue

            // A duplicate entry of the market sale voided the same afternoon (DEC-67).
            var dupKg = parts[1].Sum(c => c.Kg);
            var duplicate = new Sale
            {
                Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, CustomerId = _market.Id, SaleDate = day,
                DispatchReceiptNo = NextReceiptNo(day.Year), PaymentTerms = "Cash on delivery",
                VoidReason = "Entered twice; kept on the earlier receipt", IsDeleted = true, DeletionTime = Local(day, 15), DeleterUserId = _ownerId,
                Lines = new List<SaleLine> { new() { TenantId = _t, HarvestId = h.Id, Kg = dupKg, PricePerKg = 365m, PriceMethod = PriceMethod.Fixed } },
            };
            _context.Sales.Add(duplicate);
            Discard(h, new List<HarvestCrate> { h.Crates.Last() }, DisposalReason.StaffOrHomeUse, "Kept for the farm household");
        }

        // ---- EP-01 Partial #2 at DOC 74 (~19.8 g): total-weight-only harvest, sold over two days, 8 kg given away, remainder scheduled for follow-up ----
        if (ep01.LastDoc >= 74)
        {
            var abw = Math.Max(18.5m, Math.Round(ModelAbw(ep01, 74), 1));
            var kg = Math.Round(MidPiecesOn(ep01, 74) * abw / 1000m, 1);
            var h = TotalOnlyHarvest(ep01, 74, 5, HarvestType.Partial, kg, abw, _processor);
            h.FollowUpOn = _today.AddDays(3); // chosen future follow-up day (DEC-140)
            var day = stocking.AddDays(74);
            var firstKg = Math.Round(kg * 0.50m, 1);
            var secondKg = Math.Round(kg * 0.25m, 1);
            SellTotalKgBase(h, _processor, day, firstKg, Pay.Cash, Base12Price, Base12Grams, Base12StepPerG);
            SellTotalKgFixed(h, _market, day.AddDays(1) <= Yesterday ? day.AddDays(1) : day, secondKg, 370m, Pay.Cash);
            h.Disposals.Add(new HarvestDisposal { TenantId = _t, HarvestId = h.Id, Kg = 8m, Reason = DisposalReason.GivenAway, Note = "Given to neighboring households along coastal road" });
        }

        // ---- EP-01 Partial Emergency at powerCutDoc (ShrimpLeft = true): batch stays Stocked; custom per-sale Base-10 terms ----
        if (ep01.LastDoc >= powerCutDoc)
        {
            var abw = Math.Max(19.0m, Math.Round(ModelAbw(ep01, powerCutDoc), 1));
            var kg = Math.Round(MidPiecesOn(ep01, powerCutDoc) * abw / 1000m, 1);
            var h = Harvest(ep01, powerCutDoc, 7, HarvestType.Emergency, kg, abw, _crate, _trader, details: e =>
            {
                e.ShrimpLeft = true;
                e.EmergencyReason = EmergencyReason.PoorWaterConditions;
                e.EmergencyNote = "Power interruption from 01:00 to 04:30; harvested part of the pond at dawn to lower oxygen demand while keeping the crop running.";
            });
            var day = stocking.AddDays(powerCutDoc);
            // Custom per-sale Base-10 terms (₱220 + ₱6/g, DEC-210) agreed with the trader for that morning's catch.
            SellBase(h, _trader, day, h.Crates, Pay.Cash, 220m, 10m, 6m);
        }

        // ---- EP-02 Emergency harvest at DOC 66 (~14.8 g, DiseaseConcern, ShrimpLeft = false): Base-10 & distress fixed sales, spoiled, overdue follow-up ----
        if (ep02.LastDoc >= ep02.EndDoc)
        {
            var abw = Math.Round(ep02.FinalAbw, 1); // 14.8 g salvage harvest
            var h = Harvest(ep02, ep02.EndDoc, 5, HarvestType.Emergency, ModelAlive(ep02, ep02.EndDoc) * abw / 1000m, abw, _crate, _processor, setAsideKg: 20m, details: e =>
            {
                e.ShrimpLeft = false;
                e.EmergencyReason = EmergencyReason.DiseaseConcern;
                e.EmergencyNote = "Losses rising for a week after suspected vibriosis; the whole pond was harvested at 14.8 g to salvage the crop.";
            });
            var day = stocking.AddDays(ep02.EndDoc);
            var parts = Share(h.Crates.SkipLast(1).ToList(), h.TotalKg * 0.72m, 120m);
            SellBase(h, _processor, day, parts[0], Pay.Bank, Base10Price, Base10Grams, Base10StepPerG, paidOn: day.AddDays(3));
            // Credit sale to the trader not yet due (Net 45 days), plus distress fixed price ₱215/kg.
            SellFixed(h, _trader, day, parts[1], 215m, Pay.Unpaid, dueDate: _today.AddDays(12), terms: "Net 45 days");
            Discard(h, new List<HarvestCrate> { h.Crates.Last() }, DisposalReason.SpoiledOrLost, "Soft and damaged shrimp set aside at weighing");
            // parts[2] stays unsold past the farm's 7-day follow-up window -> shows on Dashboard UnsoldFollowUps!
            ep02.Batch.ApplyHarvestOutcome(h.EmptiesPond, wasFinal: false);
        }

        Save();

        // Receipts: N315 left low (< 60 kg reorder level); dolomite DL-261001 left negative and flagged NeedsReconciliation!
        foreach (var (fs, s) in feed.Select((f, s) => (f, s)))
        {
            for (var k = 0; k < fs.Lots.Count; k++)
            {
                var (lot, cap) = fs.Lots[k];
                var used = fs.Used.GetValueOrDefault(lot.Id);
                if (s == FeedCodes.Length - 1 && k == fs.Lots.Count - 1)
                {
                    // Leave between 8 and 27 kg of N315 on hand (< 60 kg reorder level) so the Low stock alert fires.
                    var targetReceipt = Math.Max(FeedCodes[s].Pack, Packs(used + 8m, FeedCodes[s].Pack));
                    Receipt(lot, targetReceipt);
                }
                else
                {
                    Receipt(lot, cap ?? Packs(used, FeedCodes[s].Pack) + FeedCodes[s].Pack * (s >= 4 && s < FeedCodes.Length - 1 ? 2 : 0));
                }
            }
        }

        Receipt(probiotic, Packs(-Balance(probiotic), 1m) + 6m);
        var dolomiteUsed = -Balance(dolomite);
        Move(dolomite, Local(dolomite.ReceivedDate, 9), StockMovementType.Receipt, Math.Max(0m, Math.Floor((dolomiteUsed - 25m) / 50m) * 50m), null,
            reason: "Second delivery of 28 Nov not entered yet");
        dolomite.NeedsReconciliation = true;
        Save();
        return grows;
    }

    // ================================================================ cycle 5: EP-03 from 9 Nov 2026, early culture

    private List<Grow> SeedEarlyCycle(Pond pond, HatcherySource hatchery, InventoryItem[] feeds, PondStocks stock)
    {
        var stocking = EarlyStocking;
        var lastDoc = Math.Clamp(Yesterday.DayNumber - stocking.DayNumber, 0, MaxCultureDays - 1);
        if (lastDoc < 1)
        {
            return new List<Grow>();
        }

        var prep = PrepareRound(new[] { pond }, stocking, stock, "261015");
        var delivery = Delivery(hatchery, stocking, "DR-RDX-1109", 14, plOnPapers: 95_000, plCounted: 96_000, null,
            "Picked up at the hatchery in Bawing; oxygenated bags. SFSC to follow from the hatchery.");
        var cycle = Cycle("2026-11-RDX-01", delivery);

        var feed = FeedCodes.Select((f, s) =>
        {
            var date = stocking.AddDays(Math.Min(f.FromDoc - 3, lastDoc));
            return Stock(NewLot(feeds[s], $"{f.Code}-{date:yyMMdd}-E", f.CostPerKg, date, FeedDealer));
        }).ToArray();
        var probiotic = _context.InventoryLots.Local.First(l => l.LotNumber == "PB-260905");
        var dolomite = _context.InventoryLots.Local.First(l => l.LotNumber == "DL-261001");

        // Three days before yesterday a cast-net sample came out 26% low -> Open EntryFlag (DEC-188); resampled yesterday.
        // Dawn DO below 4 ppm on the last logged day with no action note yet -> Open WaterQualityAlert on Dashboard.
        var g = new Grow
        {
            EndDoc = 82, Survival = 0.80m, FinalAbw = 21.0m, Fcr = 1.36m, Wet = true, Salt = 300, Pond = pond, Pl = 96_000, Stocking = stocking, LastDoc = lastDoc,
            RainDocs = new[] { 6, 15 }, MoltDocs = new[] { 18 },
            LowDoDocs = lastDoc >= 10 ? new[] { lastDoc } : Array.Empty<int>(),
            AbwDropDoc = lastDoc >= 20 ? lastDoc - 3 : 0,
            MissingFeedDoc = lastDoc >= 6 ? lastDoc - 2 : 0,
            Feed = feed, Probiotic = probiotic, Dolomite = dolomite,
        };
        g.Batch = Stock(cycle, g, "A", hatchery);
        ChargePrepToBatch(prep[pond.Id], g.Batch.Id);
        if (lastDoc >= 15)
        {
            AddGrowOutPlanUpdate(g.Batch, stocking.AddDays(15));
        }

        LogDays(g);
        if (Balance(dolomite) < 0)
        {
            dolomite.NeedsReconciliation = true;
        }

        Save();

        foreach (var (fs, s) in feed.Select((f, s) => (f, s)))
        {
            var lot = fs.Lots[0].Lot;
            var used = fs.Used.GetValueOrDefault(lot.Id);
            if (used > 0 || s == 4)
            {
                Receipt(lot, Packs(used, FeedCodes[s].Pack) + (s == 4 ? 8 * FeedCodes[s].Pack : 0m));
            }
            else
            {
                _context.InventoryLots.Remove(lot);
            }
        }

        var ahead = NewLot(feeds[5], $"N314-{Yesterday.AddDays(-4):yyMMdd}-E", FeedCodes[5].CostPerKg, Yesterday.AddDays(-4), FeedDealer);
        Receipt(ahead, 15 * FeedCodes[5].Pack);
        Save();
        return new List<Grow> { g };
    }

    // ================================================================ live preparation rounds & fry delivery pipeline

    private void SeedAbandonedPrepAndMaintenance(Pond ep04, PondStocks stock)
    {
        var lime = NewLot(stock.AgLime, "AL-260502", 5.5m, new DateOnly(2026, 5, 2), "Agri supply, Bula", 720);
        Receipt(lime, 150m);
        var abandoned = new PondPreparationRound
        {
            TenantId = _t, CreatorUserId = _techId, PondId = ep04.Id,
            StartedAtUtc = Local(new DateOnly(2026, 5, 2), 8),
            UsedAtUtc = Local(new DateOnly(2026, 5, 6), 8, 30), // abandoned, never linked to a batch (DEC-201)
        };
        _context.PondPreparationRounds.Add(abandoned);
        Save();
        PrepWork(abandoned, Local(new DateOnly(2026, 5, 2), 9), "Drained after the harvest; bottom scraped and left to dry.");
        PrepApply(abandoned, null, Local(new DateOnly(2026, 5, 4), 9), "Agricultural lime spread over the dry bottom.", (lime, 150m));
        _context.PondHistories.Add(new PondHistory
        {
            TenantId = _t, CreatorUserId = _ownerId, PondId = ep04.Id, ChangeDateUtc = Local(new DateOnly(2026, 5, 6), 8, 30), ChangeType = PondChangeType.PreparationChange,
            Description = "Preparation abandoned. Reason: Seepage found along the north dike before filling; dike must be re-compacted.",
        });

        ep04.ManualStatus = PondManualStatus.UnderMaintenance;
        _context.PondHistories.Add(new PondHistory
        {
            TenantId = _t, CreatorUserId = _ownerId, PondId = ep04.Id, ChangeDateUtc = Local(new DateOnly(2026, 5, 6), 9), ChangeType = PondChangeType.StatusChange,
            Description = "Status changed to Under maintenance: seepage along the north dike; dike to be re-compacted and the monk gate boards replaced.",
        });
        Save();
    }

    /// <summary>
    /// EP-05 Prepared (ready for "Stock a batch" with today's received RDEX delivery), EP-06 Under preparation, and deliveries
    /// at every other step (Ordered due today, Ordered due in 14 days, Cancelled, and Rejected from a pending hatchery).
    /// </summary>
    private void SeedLivePreparationAndDeliveries(Pond ep05, Pond ep06, HatcherySource rdx, HatcherySource sna, HatcherySource gsh, HatcherySource pending, PondStocks stock)
    {
        var lime = NewLot(stock.AgLime, $"AL-{_today.AddDays(-14):yyMMdd}", 5.5m, _today.AddDays(-14), "Agri supply, Bula", 720);
        var chlorine = NewLot(stock.Chlorine, $"CL-{_today.AddDays(-8):yyMMdd}", 140m, _today.AddDays(-8), "Aqua vet supply, GenSan", 720);
        var probiotic = NewLot(stock.Probiotic, $"PB-{_today.AddDays(-5):yyMMdd}", 1180m, _today.AddDays(-5), "AquaBac distributor, GenSan");
        Receipt(lime, 450m);
        Receipt(chlorine, 45m);
        Receipt(probiotic, 4m);

        // EP-05: marked Prepared two days ago (Pond stock on no batch yet -> Finance "in ponds waiting to be stocked").
        var r5 = new PondPreparationRound
        {
            TenantId = _t, CreatorUserId = _tech2Id, PondId = ep05.Id,
            StartedAtUtc = Local(_today.AddDays(-14), 7),
            PreparedAtUtc = Local(_today.AddDays(-2), 15), PreparedByUserId = _tech2Id,
        };
        _context.PondPreparationRounds.Add(r5);
        Save();
        PrepWork(r5, Local(_today.AddDays(-14), 9), "Flushed the new earthen pond; bottom dried and compacted.");
        PrepApply(r5, null, Local(_today.AddDays(-10), 9), "1.5 t/ha agricultural lime on bottom and dikes.", (lime, 200m));
        PrepWork(r5, Local(_today.AddDays(-6), 10), "Filled to 1.3 m with seawater through 300-micron filter bags.");
        PrepApply(r5, null, Local(_today.AddDays(-5), 9), "Chlorinated filled water; paddlewheels running.", (chlorine, 30m));
        PrepApply(r5, null, Local(_today.AddDays(-2), 10), "Chlorine zero; Bacillus probiotic added for water color.", (probiotic, 1m));

        // EP-06: Under preparation (started 8 days ago, not marked Prepared yet).
        var r6 = new PondPreparationRound
        {
            TenantId = _t, CreatorUserId = _tech2Id, PondId = ep06.Id,
            StartedAtUtc = Local(_today.AddDays(-8), 7),
        };
        _context.PondPreparationRounds.Add(r6);
        Save();
        PrepWork(r6, Local(_today.AddDays(-8), 9), "Drained rain water; bottom leveled and left in the sun.");
        PrepApply(r6, null, Local(_today.AddDays(-3), 9), "Agricultural lime broadcast on the dry pond floor.", (lime, 150m));

        // Received at the gate today without a prior order (DEC-131, DEC-213): ready to stock into EP-05 (127,500 PL = 85 PL/m²).
        var ready = new FryDelivery
        {
            TenantId = _t, CreatorUserId = _ownerId, HatcheryId = rdx.Id, FryReceiptNo = $"RDX-DR-{_today:MMdd}", DeliveryDate = _today,
            PlAgeDays = 12, PlOrdered = 127_500, PlReceived = 128_500, CostPhp = Math.Round(128_500 * FryPricePerPl, 0),
            ReceivedAtUtc = Local(_today, 5, 15), SfscNo = null, // blank SFSC shows DEC-79 warning during Stock a batch
            Notes = "Delivered at dawn from Bawing for EP-05 (127,500 PL at 85 PL/m²). SFSC paper to follow.",
        };
        _context.FryDeliveries.Add(ready);
        Save();
        _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _tech2Id, DeliveryId = ready.Id, Status = FryDeliveryStatus.Received, ChangedAtUtc = Local(_today, 5, 15), Note = "Recorded at arrival" });

        // Waiting orders (DEC-202: orders have no CostPhp or FryReceiptNo until received; DEC-213: offered first in Receive fry).
        var dueToday = new FryDelivery { TenantId = _t, CreatorUserId = _ownerId, HatcheryId = sna.Id, DeliveryDate = _today, PlAgeDays = 12, PlOrdered = 96_000, Notes = "Ordered for EP-06 once filling finishes." };
        var futureOrder = new FryDelivery { TenantId = _t, CreatorUserId = _ownerId, HatcheryId = sna.Id, DeliveryDate = _today.AddDays(14), PlAgeDays = 12, PlOrdered = 127_500, Notes = "For EP-02 after drying and preparation." };
        var cancelled = new FryDelivery { TenantId = _t, CreatorUserId = _ownerId, HatcheryId = gsh.Id, DeliveryDate = _today.AddDays(-18), PlAgeDays = 12, PlOrdered = 127_500, Notes = "Originally booked for EP-05." };
        var refused = new FryDelivery { TenantId = _t, CreatorUserId = _ownerId, HatcheryId = pending.Id, DeliveryDate = new DateOnly(2026, 11, 7), PlAgeDays = 9, PlOrdered = 96_000, Notes = "Offered for EP-03." };
        _context.FryDeliveries.AddRange(dueToday, futureOrder, cancelled, refused);
        Save();

        _context.FryDeliveryStatusChanges.AddRange(
            new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = dueToday.Id, Status = FryDeliveryStatus.Ordered, ChangedAtUtc = Local(_today.AddDays(-7), 9), Note = "Order recorded; due today" },
            new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = futureOrder.Id, Status = FryDeliveryStatus.Ordered, ChangedAtUtc = Local(Yesterday, 10), Note = "Order recorded" },
            new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = cancelled.Id, Status = FryDeliveryStatus.Ordered, ChangedAtUtc = Local(_today.AddDays(-28), 10), Note = "Order recorded" },
            new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = cancelled.Id, Status = FryDeliveryStatus.Cancelled, ChangedAtUtc = Local(_today.AddDays(-20), 14), Note = "Hatchery spawning delayed; rebooked with RDEX" },
            new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = refused.Id, Status = FryDeliveryStatus.Ordered, ChangedAtUtc = Local(new DateOnly(2026, 10, 30), 10), Note = "Order recorded" },
            new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _techId, DeliveryId = refused.Id, Status = FryDeliveryStatus.Rejected, ChangedAtUtc = Local(new DateOnly(2026, 11, 7), 5), Note = "PL9, below the farm's PL10 minimum, and weak in the stress test; hatchery's BFAR accreditation still pending" }
        );
        Save();
    }

    // ================================================================ building blocks

    private const string FeedDealer = "Feed dealer, National Highway, GenSan";

    private FeedStock Stock(InventoryLot lot, decimal? cap = null)
    {
        var fs = new FeedStock();
        fs.Lots.Add((lot, cap));
        return fs;
    }

    private Pond AddPond(PondNamePrefix prefix, int number, decimal lengthM, decimal widthM, PondConstructionType type, DateOnly createdOn, decimal? areaM2 = null, string aeration = null)
    {
        var earthen = type == PondConstructionType.Earthen;
        var pond = new Pond
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, CreationTime = Local(createdOn, 9), PrefixId = prefix.Id, Number = number, PondCode = PondNaming.FormatCode(prefix.ShortCode, number),
            LotNumber = ++_pondLotNo, LengthM = areaM2.HasValue ? null : lengthM, WidthM = areaM2.HasValue ? null : widthM, AreaM2 = areaM2 ?? lengthM * widthM,
            MaxDepthM = earthen ? 1.4m : 1.5m, ConstructionType = type,
            InletType = earthen ? "PVC pipe with 300-micron filter bag" : "Pumped from the reservoir through a sand filter and UV",
            OutletType = earthen ? "Monk with gate boards" : "Central drain with standpipe",
            AerationSystem = aeration ?? (lengthM * widthM >= 1_500m ? "Paddlewheel x4, 1 hp each" : "Paddlewheel x3, 1 hp each"),
        };
        _context.Ponds.Add(pond);
        _context.PondHistories.Add(new PondHistory
        {
            TenantId = _t, CreatorUserId = _ownerId, PondId = pond.Id, ChangeDateUtc = pond.CreationTime, ChangeType = PondChangeType.Created,
            Description = $"Pond {pond.PondCode} ({PondNaming.DisplayName(prefix.Name, number)}) created ({pond.AreaM2:0.##} m², max depth {pond.MaxDepthM:0.##} m). Status Available.",
        });
        return pond;
    }

    // The phone numbers are placeholders (0917 000 …), not the hatcheries' own; the form requires one.
    private HatcherySource Hatchery(string name, string shortCode, string address, string accreditationNo, string phone)
    {
        var h = new HatcherySource
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, Name = name, ShortCode = shortCode, Address = address, Phone = phone,
            BfarAccreditationNo = accreditationNo, AccreditationStatus = AccreditationStatus.Accredited,
        };
        _context.HatcherySources.Add(h);
        return h;
    }

    private HatcheryCertificate AddAccreditation(HatcherySource h, string accreditationNo, DateOnly expires)
    {
        var cert = new HatcheryCertificate
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, HatcheryId = h.Id, CertificateType = CertificateType.BfarAccreditation,
            // A BFAR accreditation runs three years, so the sample's issue date is three years before it expires (DEC-239).
            CertificateNo = accreditationNo, IssueDate = expires.AddYears(-3).AddDays(1), ExpiryDate = expires,
        };
        _context.HatcheryCertificates.Add(cert);
        return cert;
    }

    /// <summary>Pond preparation before stocking (DEC-201): free-text work entries plus Pond Stock application entries.</summary>
    private Dictionary<Guid, List<PondPreparationEntry>> PrepareRound(Pond[] ponds, DateOnly stocking, PondStocks stock, string lotSuffix)
    {
        var start = stocking.AddDays(-25);
        var lime = NewLot(stock.AgLime, $"AL-{lotSuffix}", 5.5m, start.AddDays(8), "Agri supply, Bula", 720);
        var chlorine = NewLot(stock.Chlorine, $"CL-{lotSuffix}", 140m, start.AddDays(14), "Aqua vet supply, GenSan", 720);
        var probiotic = NewLot(stock.Probiotic, $"PB-PREP-{lotSuffix}", 1150m, start.AddDays(18), "AquaBac distributor, GenSan");
        decimal limeUsed = 0, chlorineUsed = 0, probUsed = 0;
        var appsByPond = new Dictionary<Guid, List<PondPreparationEntry>>();

        foreach (var pond in ponds)
        {
            var round = new PondPreparationRound
            {
                Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _techId, PondId = pond.Id, StartedAtUtc = Local(start, 7),
                PreparedAtUtc = Local(stocking.AddDays(-2), 15), PreparedByUserId = _techId, UsedAtUtc = Local(stocking, 7),
            };
            _context.PondPreparationRounds.Add(round);

            var limeKg = Math.Round(pond.AreaM2 * 0.15m / 50m) * 50m; // ~1.5 t/ha in 50 kg bags
            var chlorineKg = Math.Round(pond.AreaM2 / 1000m * 20m);
            var probKg = Math.Max(1m, Math.Round(pond.AreaM2 / 1000m));

            PrepWork(round, Local(start, 9), "Drained the pond; bottom left to dry in the sun.");
            PrepWork(round, Local(start.AddDays(6), 9), "Bottom cracked dry; tilled and leveled; sludge pushed out at the monk.");
            var a1 = PrepApply(round, null, Local(start.AddDays(10), 9), "Broadcast over the dry bottom and dike slopes.", (lime, limeKg));
            PrepWork(round, Local(start.AddDays(15), 9), "Filled to 1.3 m with seawater through 300-micron filter bags.");
            var a2 = PrepApply(round, null, Local(start.AddDays(16), 9), "Disinfected filled water; paddlewheels running.", (chlorine, chlorineKg));
            var a3 = PrepApply(round, null, Local(start.AddDays(21), 9), "No chlorine residual left; seeded water color ahead of stocking.", (probiotic, probKg));

            appsByPond[pond.Id] = new List<PondPreparationEntry> { a1, a2, a3 };
            limeUsed += limeKg;
            chlorineUsed += chlorineKg;
            probUsed += probKg;
        }

        // Extra 2 bags on the Sep 2026 lime receipt so EP-01's post-stocking correction stays positive.
        Receipt(lime, Packs(limeUsed + (lotSuffix == "260818" ? 100m : 0m), 50m));
        Receipt(chlorine, Packs(chlorineUsed, 45m));
        Receipt(probiotic, Packs(probUsed, 1m));
        return appsByPond;
    }

    private PondPreparationEntry PrepWork(PondPreparationRound round, DateTime at, string description)
    {
        var entry = new PondPreparationEntry
        {
            TenantId = _t, CreatorUserId = _techId, RoundId = round.Id, ObservedAtUtc = at,
            Kind = PreparationEntryKind.Work, Description = description,
        };
        _context.PondPreparationEntries.Add(entry);
        return entry;
    }

    private PondPreparationEntry PrepApply(PondPreparationRound round, Guid? batchId, DateTime at, string note, params (InventoryLot Lot, decimal Qty)[] usages)
    {
        var entry = new PondPreparationEntry
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _techId, RoundId = round.Id, ObservedAtUtc = at,
            Kind = PreparationEntryKind.Application, Description = note ?? string.Empty,
        };
        _context.PondPreparationEntries.Add(entry);
        foreach (var (lot, qty) in usages)
        {
            Move(lot, at, StockMovementType.Usage, -qty, batchId, preparationEntryId: entry.Id);
        }

        return entry;
    }

    private void ChargePrepToBatch(IEnumerable<PondPreparationEntry> entries, Guid batchId)
    {
        var ids = entries.Select(e => e.Id).ToHashSet();
        foreach (var m in _context.StockMovements.Local.Where(m => m.PreparationEntryId != null && ids.Contains(m.PreparationEntryId.Value)))
        {
            m.BatchId = batchId;
        }
    }

    /// <summary>Simulates a post-stocking preparation correction (DEC-201): reverses the original lime movement and records the corrected quantity.</summary>
    private void CorrectPreparationAfterStocking(PondPreparationEntry limeEntry, PondBatch batch, DateOnly correctedOn)
    {
        var orig = _context.StockMovements.Local.Single(m => m.PreparationEntryId == limeEntry.Id && m.Type == StockMovementType.Usage);
        if (orig.Id == Guid.Empty) orig.Id = Guid.NewGuid();
        var lot = _context.InventoryLots.Local.Single(l => l.Id == orig.LotId);
        var oldKg = -orig.Quantity;
        var newKg = oldKg + 50m;
        var at = Local(correctedOn, 11);
        var rev = Move(lot, at, StockMovementType.Adjustment, oldKg, batch.Id, reason: "Correction of preparation entry. Miscounted one 50 kg bag on the dike.", preparationEntryId: limeEntry.Id);
        rev.ReversesMovementId = orig.Id;
        Move(lot, limeEntry.ObservedAtUtc, StockMovementType.Usage, -newKg, batch.Id, preparationEntryId: limeEntry.Id);
        _context.PondHistories.Add(new PondHistory
        {
            TenantId = _t, CreatorUserId = _ownerId, PondId = batch.PondId, ChangeDateUtc = at, ChangeType = PondChangeType.PreparationChange,
            Description = $"Preparation entry edited (batch {batch.BatchCode}): Miscounted one 50 kg bag on the dike. Was: Applied Agricultural lime {oldKg:0} kg. Now: Applied Agricultural lime {newKg:0} kg.",
        });
    }

    private FryDelivery Delivery(HatcherySource hatchery, DateOnly date, string receiptNo, int plAge, long plOnPapers, long plCounted, string sfsc, string notes, decimal unitPrice = FryPricePerPl)
    {
        var d = new FryDelivery
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, HatcheryId = hatchery.Id, FryReceiptNo = receiptNo, DeliveryDate = date, PlAgeDays = plAge,
            PlOrdered = plOnPapers, PlReceived = plCounted, CostPhp = Math.Round(plCounted * unitPrice, 0),
            SfscNo = sfsc, ReceivedAtUtc = Local(date, 5), StockingFinishedAtUtc = Local(date, 10), StockingFinishedByUserId = _ownerId, Notes = notes,
        };
        _context.FryDeliveries.Add(d);
        _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = d.Id, Status = FryDeliveryStatus.Ordered, ChangedAtUtc = Local(date.AddDays(-12), 10), Note = "Ordered by phone" });
        _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _techId, DeliveryId = d.Id, Status = FryDeliveryStatus.Received, ChangedAtUtc = Local(date, 5), Note = "Counted by hand: one bag counted, times the bags" });
        return d;
    }

    private ProductionCycle Cycle(string code, FryDelivery delivery)
    {
        var cycle = new ProductionCycle { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, CycleCode = code, Status = CycleStatus.Active, FryDeliveryId = delivery.Id };
        _context.ProductionCycles.Add(cycle);
        return cycle;
    }

    private PondBatch Stock(ProductionCycle cycle, Grow g, string letter, HatcherySource hatchery, decimal targetAbwG = 18m, bool trayFromDayOne = false)
    {
        var round = _context.PondPreparationRounds.Local.Where(r => r.PondId == g.Pond.Id && r.TenantId == _t).OrderByDescending(r => r.StartedAtUtc).First();
        var settings = _context.FarmSettings.IgnoreQueryFilters().First(s => s.Id == _t);
        var system = settings.FarmingSystem;
        var band = _context.DensityBands.AsNoTracking().FirstOrDefault(b => b.FarmingSystem == system && b.ConstructionType == g.Pond.ConstructionType);
        var certs = _context.HatcheryCertificates.Local.Where(c => c.HatcheryId == hatchery.Id).ToList();
        var accreditation = HatcheryCertificate.CurrentAccreditation(certs, g.Stocking);
        var batch = new PondBatch
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, CycleId = cycle.Id, PondId = g.Pond.Id, PreparationRoundId = round.Id, Letter = letter, BatchCode = $"{cycle.CycleCode}-{letter}",
            Status = BatchStatus.Stocked, StockedAtUtc = Local(g.Stocking, 7, 10 + letter[0] % 5 * 10), StockingDate = g.Stocking, PondAreaM2AtStocking = g.Pond.AreaM2,
            PlCountStocked = g.Pl, AcclimationMinutes = 45, InitialSurvivalEstimatePct = 95,
            FarmingSystemAtStocking = system, ConstructionTypeAtStocking = g.Pond.ConstructionType, DensityFlag = band?.Judge(g.Pl / g.Pond.AreaM2),
            HatcheryCertificationStatusAtStocking = hatchery.DescribeCertification(accreditation, null, g.Stocking),
            HatcheryAccreditationId = accreditation?.Id,
            TargetHarvestAbwG = targetAbwG, MaxCultureDays = MaxCultureDays,
        };
        _context.PondBatches.Add(batch);
        _context.BatchCulturePlans.Add(new BatchCulturePlan
        {
            TenantId = _t, CreatorUserId = _ownerId, BatchId = batch.Id, EffectiveFrom = g.Stocking,
            FeedingTimes = settings.FeedingTimes, TrayCheckEveryFeeding = trayFromDayOne || settings.TrayCheckEveryFeeding,
            WaterScheduleJson = settings.WaterScheduleJson,
        });
        return batch;
    }

    /// <summary>DEC-198: dated culture-plan update at DOC 15 when pelleted grower feed starts on the four feeding trays.</summary>
    private void AddGrowOutPlanUpdate(PondBatch batch, DateOnly fromDate)
    {
        _context.BatchCulturePlans.Add(new BatchCulturePlan
        {
            TenantId = _t, CreatorUserId = _ownerId, BatchId = batch.Id, EffectiveFrom = fromDate,
            FeedingTimes = FeedingSchedule.DefaultTimes, TrayCheckEveryFeeding = true, WaterScheduleJson = GrowOutWaterSchedule,
            Reason = "Switched to pelleted grower feed (N312); four feeding trays checked at every feeding and weekly TAN, nitrite and alkalinity added.",
        });
    }

    private Harvest Harvest(Grow g, int doc, int hour, HarvestType type, decimal kg, decimal abw, ContainerType container, Customer customer, decimal setAsideKg = 0m, Action<Harvest> details = null)
    {
        var day = g.Stocking.AddDays(doc);
        var key = (day.Year, g.Pond.LotNumber.Value);
        var n = _lotHarvests[key] = _lotHarvests.GetValueOrDefault(key) + 1;
        var crates = CrateTally(Math.Max(container.NominalKg ?? 20m, Math.Round(kg, 1) - setAsideKg), Rng(g.Salt, doc, 9), container);
        if (setAsideKg > 0)
        {
            crates.Add(new HarvestCrate { TenantId = _t, CrateNo = crates.Count + 1, Kg = setAsideKg, GrossKg = container.TareKg.HasValue ? setAsideKg + container.TareKg : null, TareKg = container.TareKg, ContainerTypeId = container.Id, ContainerName = container.Name });
        }

        var h = new Harvest
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _techId, BatchId = g.Batch.Id, HarvestedAtUtc = Local(day, hour), HarvestType = type,
            LotCode = HarvestLotCoder.Format(day.Year, _lotPlace.Area, _lotPlace.Place, _lotPlace.Farm, g.Pond.LotNumber.Value, n),
            AbwG = abw, AbwSampleWeightG = abw * 200m, AbwSamplePieces = 200,
            CustomerId = customer?.Id, UseHarvestAbwForBiomass = type == HarvestType.Partial,
            Crates = crates, TotalKg = crates.Sum(c => c.Kg), Boxes = crates.Count,
        };
        details?.Invoke(h);
        _context.Harvests.Add(h);
        g.Facts.Harvests.Add(HarvestFact.From(h, day));
        return h;
    }

    private Harvest TotalOnlyHarvest(Grow g, int doc, int hour, HarvestType type, decimal kg, decimal abw, Customer customer)
    {
        var day = g.Stocking.AddDays(doc);
        var key = (day.Year, g.Pond.LotNumber.Value);
        var n = _lotHarvests[key] = _lotHarvests.GetValueOrDefault(key) + 1;
        var h = new Harvest
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _techId, BatchId = g.Batch.Id, HarvestedAtUtc = Local(day, hour), HarvestType = type,
            LotCode = HarvestLotCoder.Format(day.Year, _lotPlace.Area, _lotPlace.Place, _lotPlace.Farm, g.Pond.LotNumber.Value, n),
            AbwG = abw, AbwSampleWeightG = abw * 200m, AbwSamplePieces = 200,
            CustomerId = customer?.Id, UseHarvestAbwForBiomass = false,
            TotalKg = kg, Boxes = (int)Math.Ceiling(kg / 20m),
        };
        _context.Harvests.Add(h);
        g.Facts.Harvests.Add(HarvestFact.From(h, day));
        return h;
    }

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

    private string NextReceiptNo(int year)
    {
        var n = _saleNos[year] = _saleNos.GetValueOrDefault(year) + 1;
        return $"DR-{year}-{n:0000}";
    }

    private Sale SellBase(Harvest h, Customer customer, DateOnly day, List<HarvestCrate> crates, Pay pay,
        decimal basePrice, decimal baseGrams, decimal stepPerG, DateOnly? paidOn = null, decimal partAmount = 0m)
    {
        if (crates.Count == 0) return null;
        var kg = crates.Sum(c => c.Kg);
        var price = SaleLine.BaseGramsPrice(basePrice, baseGrams, stepPerG, h.AbwG.Value);
        var line = new SaleLine
        {
            TenantId = _t, HarvestId = h.Id, Kg = kg,
            PricePerKg = price, PriceMethod = PriceMethod.BaseGrams,
            BasePricePerKg = basePrice, BaseGrams = baseGrams, StepPerG = stepPerG, PriceAbwG = h.AbwG,
        };
        return SaveSale(customer, day, line, crates, pay, paidOn, partAmount);
    }

    private Sale SellFixed(Harvest h, Customer customer, DateOnly day, List<HarvestCrate> crates, decimal pricePerKg, Pay pay,
        DateOnly? paidOn = null, DateOnly? dueDate = null, string terms = null)
    {
        if (crates.Count == 0) return null;
        var kg = crates.Sum(c => c.Kg);
        var line = new SaleLine { TenantId = _t, HarvestId = h.Id, Kg = kg, PricePerKg = pricePerKg, PriceMethod = PriceMethod.Fixed };
        return SaveSale(customer, day, line, crates, pay, paidOn, 0m, dueDate, terms);
    }

    private Sale SellTotalKgBase(Harvest h, Customer customer, DateOnly day, decimal kg, Pay pay, decimal basePrice, decimal baseGrams, decimal stepPerG)
    {
        var price = SaleLine.BaseGramsPrice(basePrice, baseGrams, stepPerG, h.AbwG.Value);
        var line = new SaleLine
        {
            TenantId = _t, HarvestId = h.Id, Kg = kg, PricePerKg = price, PriceMethod = PriceMethod.BaseGrams,
            BasePricePerKg = basePrice, BaseGrams = baseGrams, StepPerG = stepPerG, PriceAbwG = h.AbwG,
        };
        return SaveSale(customer, day, line, null, pay, null, 0m);
    }

    private Sale SellTotalKgFixed(Harvest h, Customer customer, DateOnly day, decimal kg, decimal pricePerKg, Pay pay)
    {
        var line = new SaleLine { TenantId = _t, HarvestId = h.Id, Kg = kg, PricePerKg = pricePerKg, PriceMethod = PriceMethod.Fixed };
        return SaveSale(customer, day, line, null, pay, null, 0m);
    }

    private Sale SaveSale(Customer customer, DateOnly day, SaleLine line, List<HarvestCrate> crates, Pay pay, DateOnly? paidOn, decimal partAmount, DateOnly? dueDate = null, string terms = null)
    {
        var credit = pay != Pay.Cash;
        var sale = new Sale
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, CustomerId = customer.Id, SaleDate = day,
            DispatchReceiptNo = NextReceiptNo(day.Year),
            PaymentTerms = terms ?? (credit ? "Net 7 days" : "Cash on delivery"),
            DueDate = dueDate ?? (credit ? day.AddDays(7) : null),
            Lines = new List<SaleLine> { line },
        };
        switch (pay)
        {
            case Pay.Cash:
                sale.Payments.Add(new SalePayment { TenantId = _t, CreatorUserId = _ownerId, PaidOn = day, Amount = sale.Total, Method = "Cash" });
                break;
            case Pay.Bank:
                sale.Payments.Add(new SalePayment { TenantId = _t, CreatorUserId = _ownerId, PaidOn = paidOn ?? day, Amount = sale.Total, Method = "Bank transfer" });
                break;
            case Pay.Partial:
                sale.Payments.Add(new SalePayment { TenantId = _t, CreatorUserId = _ownerId, PaidOn = day, Amount = Math.Min(partAmount, sale.Total), Method = "Bank transfer" });
                break;
        }

        // DEC-228: the processor's sales are repacked into its 10 kg boxes: the full boxes, then a part-full one.
        if (_processor != null && _box != null && customer.Id == _processor.Id && _box.NominalKg is decimal each)
        {
            var full = (int)Math.Floor(line.Kg / each);
            var rest = line.Kg - full * each;
            if (full > 0)
            {
                sale.Boxes.Add(new SaleBox { TenantId = _t, RowNo = 1, ContainerTypeId = _box.Id, ContainerName = _box.Name, Count = full, Kg = full * each });
            }

            if (rest > 0)
            {
                sale.Boxes.Add(new SaleBox { TenantId = _t, RowNo = sale.Boxes.Count + 1, ContainerTypeId = _box.Id, ContainerName = _box.Name, Count = 1, Kg = rest });
            }
        }

        _context.Sales.Add(sale);
        if (crates != null)
        {
            foreach (var c in crates)
            {
                c.SaleId = sale.Id;
            }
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

    private void CloseBatch(Grow g, DateOnly closeDay)
    {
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
        var logIds = _context.ProductionLogs.Local.Where(l => l.BatchId == batch.Id).Select(l => l.Id).ToHashSet();
        foreach (var m in _context.WaterQualityMeasurements.Local.Where(m => logIds.Contains(m.LogId) && m.IsOutOfRange))
        {
            m.ResolvedAtUtc ??= batch.ClosedAtUtc;
            m.ResolvedByUserId ??= _ownerId;
        }
    }

    /// <summary>
    /// Who looks after each batch (DEC-127): Reteid had the closed cycles and looks after EP-01 and EP-02; Jun covers EP-01
    /// until two days from now; Reteid and Jun share EP-03 as equals.
    /// </summary>
    private void SeedFarm1Technicians(List<Grow> closed, List<Grow> running, List<Grow> early)
    {
        foreach (var g in closed.Concat(running))
        {
            _context.BatchTechnicians.Add(new BatchTechnician { TenantId = _t, BatchId = g.Batch.Id, UserId = _techId });
        }

        foreach (var g in early)
        {
            _context.BatchTechnicians.Add(new BatchTechnician { TenantId = _t, BatchId = g.Batch.Id, UserId = _techId });
            _context.BatchTechnicians.Add(new BatchTechnician { TenantId = _t, BatchId = g.Batch.Id, UserId = _tech2Id });
        }

        var ep01 = running.First().Batch;
        ep01.CoverUserId = _tech2Id;
        ep01.CoverUntil = _today.AddDays(2);
        Save();
    }

    /// <summary>DEC-244: the farm's people, the three with accounts linked, and their licenses and certificates (one expiring soon).</summary>
    private void SeedFarm1People()
    {
        var types = CredentialType.Defaults
            .Select((name, i) => new CredentialType { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, Name = name, SortOrder = i + 1, IsActive = true })
            .ToList();
        _context.CredentialTypes.AddRange(types);
        CredentialType T(string name) => types.First(t => t.Name == name);

        Person Add(string first, string last, string position, DateOnly? born, Sex sex, DateOnly hired, EducationLevel level, string school, string course, int? year, long? userId, string phone)
        {
            var person = new Person
            {
                Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, FirstName = first, LastName = last, Position = position, BirthDate = born, Sex = sex,
                HiredOn = hired, EducationLevel = level, School = school, Course = course, YearFinished = year, UserId = userId, Phone = phone,
                Address = "Purok 4, Siguel, General Santos City", Status = PersonStatus.Active,
            };
            _context.People.Add(person);
            return person;
        }

        void Credential(Person person, string type, string number, string issuer, DateOnly? issued, DateOnly? expires) =>
            _context.PersonCredentials.Add(new PersonCredential
            {
                Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, PersonId = person.Id, CredentialTypeId = T(type).Id,
                Number = number, IssuedBy = issuer, IssueDate = issued, ExpiryDate = expires,
            });

        Add("Emes", "Yu", "Farm owner", new DateOnly(1978, 3, 14), Sex.Male, new DateOnly(2015, 1, 5), EducationLevel.College,
            "Mindanao State University – General Santos", "BS Fisheries", 1999, _ownerId, "0917 000 1111");
        var reteid = Add("Reteid", "Ajac", "Farm technician", new DateOnly(1994, 8, 2), Sex.Male, new DateOnly(2019, 6, 1), EducationLevel.College,
            "Mindanao State University – General Santos", "BS Fisheries", 2016, _techId, "0918 222 3333");
        reteid.EmergencyName = "Lorna Ajac";
        reteid.EmergencyRelationship = "Mother";
        reteid.EmergencyPhone = "0919 444 5555";
        var al = Add("Al", "Ja", "Farm technician", new DateOnly(1998, 11, 20), Sex.Male, new DateOnly(2022, 2, 14), EducationLevel.Vocational,
            "TESDA Provincial Training Center – South Cotabato", "Aquaculture NC II", 2021, _tech2Id, "0920 666 7777");
        var caretaker = Add("Jun", "Dela Cruz", "Caretaker", new DateOnly(1985, 5, 9), Sex.Male, new DateOnly(2017, 3, 1), EducationLevel.HighSchool,
            "Siguel National High School", null, 2002, null, "0921 888 9999");
        Add("Marites", "Lumbay", "Harvest helper", new DateOnly(1990, 1, 30), Sex.Female, new DateOnly(2023, 9, 4), EducationLevel.SeniorHighSchool,
            "General Santos City National High School", "TVL – Agri-fishery arts", 2008, null, "0922 101 2020");
        var guard = Add("Romy", "Sabado", "Guard", null, Sex.Male, new DateOnly(2021, 7, 12), EducationLevel.HighSchool, null, null, null, null, null);
        guard.DidNotFinish = true;

        Credential(reteid, "PRC license", "0012345", "Professional Regulation Commission", new DateOnly(2017, 2, 10), new DateOnly(2027, 8, 2));
        Credential(reteid, "BFAR training certificate", null, "BFAR Region 12", new DateOnly(2024, 3, 18), null);
        Credential(al, "TESDA Aquaculture NC II", "21126301020345", "TESDA", new DateOnly(2021, 10, 8), new DateOnly(2026, 10, 7));
        Credential(al, "Basic occupational safety and health (OSH) training", null, "DOLE accredited training provider", new DateOnly(2025, 5, 20), null);
        Credential(caretaker, "First aid training", null, "Philippine Red Cross – South Cotabato", _today.AddYears(-2).AddDays(10), _today.AddDays(12));
        Credential(guard, "Driver's license", "R03-12-345678", "LTO", new DateOnly(2022, 4, 1), new DateOnly(2032, 4, 1));
    }

    private void SeedFarm1Documents()
    {
        // Archived earlier BFAR registration renewal, plus the current one (DEC-215).
        Document("BFAR Fishpond / Aquafarm Registration", "BFAR-R12-FP-SAMPLE-0107", new DateOnly(2022, 11, 20), new DateOnly(2025, 11, 19), archived: true);
        Document("BFAR Fishpond / Aquafarm Registration", "BFAR-R12-FP-SAMPLE-0107", new DateOnly(2025, 11, 20), new DateOnly(2028, 11, 19));
        Document("BFAR Shrimp Grow-out Farm Certification (GAqP)", "BFAR-GAQP-SAMPLE-0031", new DateOnly(2025, 12, 10), new DateOnly(2028, 12, 9), showOnPrintouts: true);
        Document("Mayor's / Business Permit", "BP-SAMPLE-2026-1184", new DateOnly(2026, 1, 15), _today.AddDays(18)); // expiring soon
        Document("Barangay Business Clearance", "BBC-SAMPLE-2026-0412", new DateOnly(2025, 12, 1), _today.AddDays(-6)); // expired: renewal filed
        Document("Environmental Compliance Certificate (ECC)", "ECC-R12-SAMPLE-2025-0219", new DateOnly(2025, 10, 30), null);
        Document("BIR Certificate of Registration (Form 2303)", "BIR-SAMPLE-412-778-905", new DateOnly(2025, 10, 5), null);
        Save();
    }

    private void Document(string preset, string number, DateOnly issued, DateOnly? expires, bool showOnPrintouts = false, bool archived = false)
    {
        var p = _context.DocumentPresets.IgnoreQueryFilters().First(x => x.TenantId == _t && x.Name == preset);
        if (showOnPrintouts)
        {
            p.ShowOnPrintouts = true;
        }

        _context.ComplianceDocuments.Add(new ComplianceDocument
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, CategoryId = p.CategoryId, PresetId = p.Id, Title = p.Name, DocumentNumber = number,
            IssuingAgency = p.DefaultIssuingAgency, IssueDate = issued, ExpiryDate = expires, IsArchived = archived,
        });
    }
}
