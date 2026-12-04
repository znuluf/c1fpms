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
/// The small sample for the Codespace "FPMS_Simple" database (Seed:SimpleSampleData=true). One test farm in General Santos
/// City with two Owners (Abi Rkabubba, Sam Amsedel) and two Technicians (Kim Onacsus, Far Ilusyam); three ponds, one of each construction
/// type, all run intensive; and one finished 75-day cycle: ponds prepared in late January, stocked 2 Feb 2026, total
/// harvest 18 Apr 2026 (DOC 75), weighed crate by crate and sold the same day with each buyer's crates on their receipt,
/// ponds cleaned and the cycle closed by 30 Apr 2026. The ponds then stand idle through the lean season (May to June). A
/// second cycle, stocked 14 Sep 2026, is running and logged up to the day before the seed date (at most the 90-day maximum
/// culture duration), with a fourth pond that was emptied by an Emergency harvest, and partial and Emergency harvests that
/// between them cover the harvest and sales scenarios (see <see cref="SeedRunningHarvests"/>). No real farm or personal data.
/// </summary>
public partial class SimpleSampleDataBuilder
{
    public const string FarmCode = "rkabubba-aqua";

    private static readonly DateOnly Stocking = new(2026, 2, 2);
    private const int CultureDays = 75;
    private static readonly DateOnly HarvestDate = Stocking.AddDays(CultureDays); // 18 Apr 2026
    private static readonly DateOnly BatchesClosed = new(2026, 4, 28);
    private static readonly DateOnly CycleClosed = new(2026, 4, 30);

    /// <summary>The running cycle's maximum culture duration (DEC-147); it is logged to at most the day before.</summary>
    private const int MaxCultureDays = 90;

    /// <summary>The day of culture of CP-02's Emergency harvest, which emptied the pond (DEC-140).</summary>
    private const int EmergencyDoc = 63;

    /// <summary>
    /// Construction type, pond number prefix, length and width (m, DEC-139), PL per m2 (intensive band for the construction),
    /// survival, ABW at day 75 (g), FCR, and the running batch's target harvest ABW (g, DEC-147).
    /// </summary>
    private sealed record PondPlan(PondConstructionType Type, string Prefix, string ShortCode, decimal LengthM, decimal WidthM, decimal Density, decimal Survival, decimal AbwG, decimal Fcr, decimal TargetAbwG)
    {
        public decimal AreaM2 => LengthM * WidthM;
    }

    private static readonly PondPlan[] Plans =
    {
        new(PondConstructionType.Earthen, "Earthen Pond", "EP", 50m, 40m, 85m, 0.78m, 15.5m, 1.35m, 15m),
        new(PondConstructionType.Concrete, "Concrete Pond", "CP", 30m, 20m, 130m, 0.82m, 16.5m, 1.25m, 19m),
        new(PondConstructionType.HdpeLined, "HDPE-lined Pond", "HP", 40m, 25m, 130m, 0.82m, 16.5m, 1.28m, 15m),
    };

    /// <summary>CP-02: a second concrete pond, first stocked in the running cycle and later emptied by an Emergency harvest.</summary>
    private static readonly PondPlan EmergencyPlan = Plans[1] with { TargetAbwG = 16m };

    /// <summary>The farm's "Base 10" pricing scheme (DEC-141): ₱210 per kg at 10 g ABW, ₱5 for each gram above or below.</summary>
    private const decimal Base10Price = 210m;
    private const decimal Base10AbwG = 10m;
    private const decimal Base10StepPerG = 5m;

    private readonly CapstoneDbContext _context;
    private int _t;
    private long _ownerId;
    private long _techId;
    /// <summary>The second technician (DEC-127): shares HP-01 with Kim and looks after CP-01.</summary>
    private long _tech2Id;
    private ContainerType _banyera;
    private ContainerType _tub;
    private Buyer _processor;
    private Buyer _market;
    private Buyer _manila;
    /// <summary>Dispatch receipts issued so far (DR-2026-0001 …), across both cycles.</summary>
    private int _saleNo;
    /// <summary>Harvests of 2026 per pond lot number, for the lot code's harvest number (DEC-83).</summary>
    private readonly Dictionary<int, int> _lotHarvests = new();
    private int _pondLotNo;
    private PriceTable _marketTable;
    private Dictionary<string, ParameterDefinition> _parameters;

    public SimpleSampleDataBuilder(CapstoneDbContext context)
    {
        _context = context;
    }

    private static DateTime Local(DateOnly d, int hour, int min = 0) =>
        DateTime.SpecifyKind(d.ToDateTime(new TimeOnly(hour, min)).AddHours(-8), DateTimeKind.Utc);

    public void Create()
    {
        var farms = new FarmSeedBuilder(_context);
        var pw = SeedOptions.DevelopmentPassword;
        var farm = farms.EnsureFarm(FarmCode, "Rkabubba Aqua Farm (test)", "Purok 3 (test data)", "General Santos City", "South Cotabato", "Tambler");
        var abi = farms.EnsureUser(farm.Id, "arkabubba", "Abi", "Rkabubba", StaticRoleNames.Tenants.FarmOwner, pw);
        farms.EnsureUser(farm.Id, "samsedel", "Sam", "Amsedel", StaticRoleNames.Tenants.FarmOwner, pw);
        var kim = farms.EnsureUser(farm.Id, "konacsus", "Kim", "Onacsus", StaticRoleNames.Tenants.FarmTechnician, pw);
        var far = farms.EnsureUser(farm.Id, "filusyam", "Far", "Ilusyam", StaticRoleNames.Tenants.FarmTechnician, pw);

        if (_context.Ponds.IgnoreQueryFilters().Any(p => p.TenantId == farm.Id))
        {
            return;
        }

        _t = farm.Id;
        _ownerId = abi.Id;
        _techId = kim.Id;
        _tech2Id = far.Id;
        _parameters = _context.ParameterDefinitions.AsNoTracking().ToDictionary(p => p.Id);

        var profile = _context.FarmProfiles.IgnoreQueryFilters().First(p => p.Id == _t);
        var settings = _context.FarmSettings.IgnoreQueryFilters().First(s => s.Id == _t);
        settings.FarmingSystem = FarmingSystem.Intensive;
        profile.PostalCode = "9500";
        profile.ContactName = "Abi Rkabubba";
        profile.ContactPhone = "0917 000 1111";
        profile.TotalAreaHectares = 0.5m;
        // The sample batches have a full reading once a week, so the schedule asks for that (DEC-94, DEC-195).
        settings.WaterScheduleJson = WaterSchedule.Write(ParameterCodes.RequiredAtStocking.Select(c => new WaterScheduleItem { Code = c, PeriodDays = 7 }));
        // Unsold shrimp are followed up a week after the harvest (DEC-140; the partner farm still has to confirm the period).
        settings.UnsoldFollowUpDays = 7;
        // Harvest targets copied to each batch at stocking, where they can be changed (DEC-147).
        settings.DefaultHarvestTargetAbwG = 16m;
        settings.DefaultMaxCultureDays = MaxCultureDays;
        // Reusable Base ABW pricing schemes (DEC-141). A scheme on the list is offered for new sales; a removed one is deleted,
        // as each sale keeps a copy of its terms (DEC-178). Property names match BaseAbwPricingSchemeDto.
        settings.BaseAbwPricingSchemesJson = JsonSerializer.Serialize(new[]
        {
            new { Id = Guid.NewGuid(), Name = "Base 10 g", BasePricePerKg = Base10Price, BaseAbwG = Base10AbwG, StepPerG = Base10StepPerG, IsActive = true },
            new { Id = Guid.NewGuid(), Name = "Processing plant, base 12 g", BasePricePerKg = 300m, BaseAbwG = 12m, StepPerG = 10m, IsActive = true },
        });
        // Harvest lot code identity (DEC-83): General Santos (0), Tambler (24), the first farm there (01).
        (profile.LotAreaCode, profile.LotPlaceCode, profile.LotFarmNumber) = (LotPlaces.GenSanArea, 24, 1);
        _context.SaveChanges();

        SeedPermits();
        Seed();
    }

    private void Seed()
    {
        // ---- Ponds: one of each construction type, named by it (EP-01, CP-01, HP-01) ----
        var ponds = new List<Pond>();
        var order = _context.PondNamePrefixes.IgnoreQueryFilters().Where(x => x.TenantId == _t).Max(x => (int?)x.SortOrder) ?? 0;
        foreach (var plan in Plans)
        {
            var prefix = _context.PondNamePrefixes.IgnoreQueryFilters().FirstOrDefault(x => x.TenantId == _t && x.ShortCode == plan.ShortCode)
                         ?? new PondNamePrefix { TenantId = _t, Name = plan.Prefix, ShortCode = plan.ShortCode, SortOrder = ++order, IsActive = true };
            if (prefix.Id == Guid.Empty)
            {
                _context.PondNamePrefixes.Add(prefix);
                _context.SaveChanges();
            }

            ponds.Add(AddPond(prefix, 1, plan, new DateOnly(2023, 11, 6)));
        }

        // ---- Resources: the three BFAR-accredited P. vannamei hatcheries of Region XII ----
        // Names, locations, accreditation numbers and expiry dates from the BFAR list of accredited P. vannamei hatcheries
        // as of 30 Nov 2025 (rows 24 to 26). Each accreditation is kept as an "Other" certificate with its expiry; issue dates
        // are read from the renewal date in the number (RNW101725 = 17 Oct 2025). Contact details are left out; health
        // certificate numbers are test values.
        HatcherySource Hatchery(string name, string shortCode, string address, string accreditationNo)
        {
            var h = new HatcherySource
            {
                TenantId = _t, CreatorUserId = _ownerId, Name = name, ShortCode = shortCode, Address = address,
                BfarAccreditationNo = accreditationNo, AccreditationStatus = AccreditationStatus.Accredited,
            };
            _context.HatcherySources.Add(h);
            _context.SaveChanges();
            return h;
        }

        HatcheryCertificate Certificate(HatcherySource h, CertificateType type, string no, DateOnly? issued, DateOnly expires)
        {
            var c = new HatcheryCertificate { TenantId = _t, CreatorUserId = _ownerId, HatcheryId = h.Id, CertificateType = type, CertificateNo = no, IssueDate = issued, ExpiryDate = expires };
            _context.HatcheryCertificates.Add(c);
            return c;
        }

        var gensanHatchery = Hatchery("Gensan Shrimp Hatchery (Charoen Pokphand Foods Philippines Corporation)", "GSH", "Brgy. Tinoto, Maasim, Sarangani Province", "HA01-R12SAR-02092013-RNW101725");
        var stoNino = Hatchery("Sto. Niño Aquaculture Corporation (larval rearing facility)", "SNA", "Brgy. Tuyan, Malapatan, Sarangani Province", "HA02-R12SAR-02092013-RNW101725");
        var rdex = Hatchery("RDEX Food International Philippines, Inc.", "RDX", "Bawing, General Santos City", "HA03-R12-GSC-080718-RNW111521");
        Certificate(gensanHatchery, CertificateType.Other, "BFAR accreditation HA01-R12SAR-02092013-RNW101725", new DateOnly(2025, 10, 17), new DateOnly(2028, 10, 17));
        Certificate(stoNino, CertificateType.Other, "BFAR accreditation HA02-R12SAR-02092013-RNW101725", new DateOnly(2025, 10, 17), new DateOnly(2028, 10, 17));
        Certificate(rdex, CertificateType.Other, "BFAR accreditation HA03-R12-GSC-080718-RNW111521", null, new DateOnly(2027, 8, 15));
        var gensanHealth = Certificate(gensanHatchery, CertificateType.Health, "HC-GSH-TEST-2026", new DateOnly(2026, 1, 5), new DateOnly(2026, 12, 31));
        var stoNinoHealth = Certificate(stoNino, CertificateType.Health, "HC-SNA-TEST-2026", new DateOnly(2026, 7, 1), new DateOnly(2027, 6, 30));
        Certificate(rdex, CertificateType.Health, "HC-RDX-TEST-2026", new DateOnly(2026, 3, 1), new DateOnly(2027, 2, 28));
        var hatchery = gensanHatchery;
        var certificate = gensanHealth;

        var processor = new Buyer { TenantId = _t, CreatorUserId = _ownerId, BuyerType = BuyerType.Company, Name = "Mindanao Shrimp Processing (test)", ContactPerson = "Q. Inspector", Phone = "0920 777 8888", Address = "Calumpang Industrial Area, General Santos City" };
        var market = new Buyer { TenantId = _t, CreatorUserId = _ownerId, BuyerType = BuyerType.Individual, Name = "Rosa Villanueva (test)", Phone = "0921 999 0000", Address = "Dadiangas Market stall 14 (test)" };
        var manila = new Buyer { TenantId = _t, CreatorUserId = _ownerId, BuyerType = BuyerType.Company, Name = "Luzon Seafood Traders (test)", ContactPerson = "L. Trader", Phone = "0917 555 1212", Address = "Navotas Fish Port Complex, Metro Manila" };
        _context.Buyers.AddRange(processor, market, manila);
        (_processor, _market, _manila) = (processor, market, manila);

        // The market buyer prices by count from her price table (DEC-82).
        _marketTable = new PriceTable
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, Name = "Rosa Villanueva – market prices", BuyerId = market.Id,
            Rows = new List<PriceTableRow>
            {
                new() { TenantId = _t, MaxCountPerKg = 40, PricePerKg = 450m },
                new() { TenantId = _t, MinCountPerKg = 41, MaxCountPerKg = 50, PricePerKg = 400m },
                new() { TenantId = _t, MinCountPerKg = 51, MaxCountPerKg = 60, PricePerKg = 380m },
                new() { TenantId = _t, MinCountPerKg = 61, MaxCountPerKg = 70, PricePerKg = 350m },
                new() { TenantId = _t, MinCountPerKg = 71, PricePerKg = 320m },
            },
        };
        _context.PriceTables.Add(_marketTable);

        // Harvest containers for the crate tally (DEC-80, DEC-181): the farm harvests into its own crates (banyeras, weighed
        // shrimp only); the processor brings its tubs (weighed with the tub) and repacks into its boxes.
        _banyera = new ContainerType { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, Name = "Banyera 20 kg", Kind = "Crate", NominalKg = 20m, SortOrder = 1, IsDefault = true };
        _tub = new ContainerType { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, Name = "Tub 25 kg – Mindanao Processing", Kind = "Crate", BuyerId = processor.Id, NominalKg = 25m, TareKg = 1.2m, SortOrder = 2 };
        var banyera30 = new ContainerType { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, Name = "Banyera 30 kg", Kind = "Crate", NominalKg = 30m, SortOrder = 3 };
        var box = new ContainerType { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, Name = "Box 10 kg – Mindanao Processing", Kind = "Box", BuyerId = processor.Id, NominalKg = 10m, SortOrder = 4 };
        _context.ContainerTypes.AddRange(_banyera, _tub, banyera30, box);

        // The partner farm's feeds by stage (DEC-61, C-06): Uni-President Nu Ri N310 to N315 (sold in sacks).
        var feeds = FeedCodes.Select((f, i) => new InventoryItem
        {
            TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.Feed, Brand = f.Brand, ProductName = f.Product, Code = f.LotPrefix, FeedType = f.Type,
            BaiRegistrationNo = $"BAI-TEST-{i + 1:0000}", Unit = "kg", ReorderLevel = f.Pack * 2, PackSize = f.Pack, PackLabel = "sack",
        }).ToArray();
        var probiotic = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Probiotic", Brand = "AquaTest", ProductName = "Bacillus probiotic", Code = "PB", Unit = "kg", ReorderLevel = 2, PackSize = 1m, PackLabel = "pack" };
        _context.InventoryItems.AddRange(feeds);
        _context.InventoryItems.Add(probiotic);
        // Pond preparation stock (DEC-201): lime for earthen ponds, calcium hypochlorite for concrete and lined ponds.
        _lime = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Lime", Brand = "AgriTest", ProductName = "Agricultural lime", Code = "AL", Unit = "kg", ActiveIngredient = "Calcium carbonate", ReorderLevel = 0, PackSize = 25m, PackLabel = "bag" };
        _chlorine = new InventoryItem { TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Disinfectant", Brand = "ChemTest", ProductName = "Calcium hypochlorite 70%", Code = "CH", Unit = "kg", ActiveIngredient = "Calcium hypochlorite", ReorderLevel = 0, PackSize = 25m, PackLabel = "pail" };
        _context.InventoryItems.AddRange(_lime, _chlorine);
        _context.SaveChanges();

        // ---- Four earlier cycles (2024 and 2025), finished and closed, for comparisons and analytics (DEC-200) ----
        SeedHistory(ponds, new[] { gensanHatchery, stoNino, gensanHatchery, rdex }, feeds, probiotic);

        // ---- PL per pond and the feed each needs: total feed = harvest x FCR, rising with the shrimp ----
        var pls = Plans.Select((p, i) => (long)(ponds[i].AreaM2 * p.Density)).ToArray();
        var schedules = Plans.Select((p, i) => FeedSchedule(pls[i] * p.Survival * p.AbwG / 1000m * p.Fcr)).ToArray();
        var lots = new InventoryLot[FeedCodes.Length];
        for (var s = 0; s < FeedCodes.Length; s++)
        {
            // Each code is bought about five days before the pond starts on it, in whole packs plus one spare.
            var f = FeedCodes[s];
            var date = Stocking.AddDays(f.FromDoc - 5);
            lots[s] = Receive(feeds[s], $"{f.LotPrefix}-{date:yyMMdd}", Packs(NeedKg(schedules, s), f.Pack) + f.Pack, f.CostPhp, date);
        }

        var probioticLot = Receive(probiotic, "PB-260125", 20m, 950m, new DateOnly(2026, 1, 25));
        var (limeLot, chlorineLot) = PrepStock(new DateOnly(2026, 1, 19), Plans);

        // ---- Fry delivery and the cycle ----
        const long deadOnArrival = 2000, countDifference = 3000;
        var delivery = new FryDelivery
        {
            TenantId = _t, CreatorUserId = _ownerId, HatcheryId = hatchery.Id, HatcheryBatchNumber = "DR-004521", DeliveryDate = Stocking, PlAgeDays = 12,
            PlReceived = pls.Sum() + deadOnArrival + countDifference, CostPhp = Math.Round((pls.Sum() + deadOnArrival + countDifference) * 0.36m, 0),
            PlHealthCertificateNo = "PLHC-20260202", SfscNo = "SFSC-2026-GSH-0202", TransportMode = TransportMode.Truck,
            StockingFinishedAtUtc = Local(Stocking, 11), StockingFinishedByUserId = _ownerId, ReceivedAtUtc = Local(Stocking, 5),
            Notes = "Picked up at the hatchery in Brgy. Tinoto, Maasim; oxygenated bags, by truck to the farm.",
        };
        _context.FryDeliveries.Add(delivery);
        _context.SaveChanges();
        _context.FryDeliveryShortfalls.Add(new FryDeliveryShortfall { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = delivery.Id, Reason = ShortfallReason.DeadOnArrival, Count = deadOnArrival, Note = "Dead in the bags on arrival" });
        _context.FryDeliveryShortfalls.Add(new FryDeliveryShortfall { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = delivery.Id, Reason = ShortfallReason.CountDifference, Count = countDifference, Note = "Hatchery count was higher than the farm's count" });
        _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = delivery.Id, Status = FryDeliveryStatus.Ordered, ChangedAtUtc = Local(new DateOnly(2026, 1, 20), 10), Note = "Ordered by phone" });
        _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _techId, DeliveryId = delivery.Id, Status = FryDeliveryStatus.Received, ChangedAtUtc = Local(Stocking, 5) });

        var cycle = new ProductionCycle { TenantId = _t, CreatorUserId = _ownerId, CycleCode = "2026-02-GSH-01", Status = CycleStatus.Active, FryDeliveryId = delivery.Id };
        _context.ProductionCycles.Add(cycle);
        _context.SaveChanges();


        for (var i = 0; i < Plans.Length; i++)
        {
            var plan = Plans[i];
            var pond = ponds[i];
            var pl = pls[i];
            var letter = ((char)('A' + i)).ToString();

            var round = new PondPreparationRound
            {
                TenantId = _t, CreatorUserId = _techId, PondId = pond.Id, StartedAtUtc = Local(new DateOnly(2026, 1, 20), 8),
                PreparedAtUtc = Local(new DateOnly(2026, 1, 30), 15), PreparedByUserId = _techId, UsedAtUtc = Local(Stocking, 7),
            };
            _context.PondPreparationRounds.Add(round);
            _context.SaveChanges();
            foreach (var (day, text) in new[]
            {
                (20, plan.Type == PondConstructionType.Earthen ? "Drained the pond; drying started." : "Drained the pond and scrubbed the walls."),
                (30, "Filled to 1.3 m with filtered seawater."),
            })
            {
                _context.PondPreparationEntries.Add(new PondPreparationEntry { TenantId = _t, CreatorUserId = _techId, RoundId = round.Id, ObservedAtUtc = Local(new DateOnly(2026, 1, day), 9), Description = text });
            }

            var band = _context.DensityBands.AsNoTracking().FirstOrDefault(b => b.FarmingSystem == FarmingSystem.Intensive && b.ConstructionType == plan.Type);
            var batch = new PondBatch
            {
                TenantId = _t, CreatorUserId = _ownerId, CycleId = cycle.Id, PondId = pond.Id, PreparationRoundId = round.Id, Letter = letter, BatchCode = $"{cycle.CycleCode}-{letter}",
                Status = BatchStatus.Stocked, StockedAtUtc = Local(Stocking, 7, 30 + i * 10), StockingDate = Stocking, PondAreaM2AtStocking = pond.AreaM2,
                PlCountStocked = pl, DeadAtStocking = 150, AcclimationMinutes = 60, InitialSurvivalEstimatePct = 95,
                FarmingSystemAtStocking = FarmingSystem.Intensive, ConstructionTypeAtStocking = plan.Type, DensityFlag = band?.Judge(plan.Density),
                HatcheryCertificationStatusAtStocking = hatchery.DescribeCertification(certificate, Stocking),
            };
            _context.PondBatches.Add(batch);
            _context.SaveChanges();
            PrepApplications(round, batch.Id, pond.AreaM2, plan.Type, Local(new DateOnly(2026, 1, 24), 9), Local(new DateOnly(2026, 1, 30), 14), limeLot, chlorineLot, probioticLot);

            // ---- Logs: pre-stocking water, four feedings a day (DEC-61), weekly water, fortnightly growth, probiotic, two mortality entries ----
            var facts = new BatchFacts { PlCountStocked = pl, PondAreaM2 = pond.AreaM2, StockingDate = Stocking };
            Water(batch, Local(Stocking.AddDays(-1), 16), LogType.PreStockingWaterQuality, 0);
            foreach (var (doc, kg) in schedules[i])
            {
                // Heavy rain: the afternoon feedings (3 and 4) were skipped (a common weather problem in the interviews).
                facts.CumulativeFeedKg += FeedDay(batch, Stocking.AddDays(doc), doc, lots, kg, doc == RainDoc ? 3 : null);
            }

            // Power interruption overnight (the problem named most in the interviews): aerators stopped, low DO at dawn, losses.
            var outage = Stocking.AddDays(OutageDoc);
            var outageWater = Readings(batch, Local(outage, 4, 30), "Power interruption from 01:00 to 04:00; aerators off. Backup generator started at 04:10.",
                (ParameterCodes.DO, 2.8m), (ParameterCodes.Temperature, 28.9m), (ParameterCodes.PH, 7.7m));
            ActionTaken(outageWater, Local(outage, 5), "Backup generator running; aerators checked.");
            var outageLog = Log(batch, Local(outage, 7), LogType.Mortality);
            var outageDead = (int)Math.Round(pl * 0.012m);
            _context.MortalityDetails.Add(new MortalityDetail
            {
                Id = outageLog.Id, TenantId = _t, Count = outageDead, Cause = MortalityCause.WaterQuality, Symptoms = "Shrimp gasping at the surface along the edges at dawn",
                ResponseAction = "Ran the backup generator; reduced the morning feed by half",
            });
            facts.Mortalities.Add(new MortalityFact { ObservedAtUtc = outageLog.ObservedAtUtc, Count = outageDead });
            Readings(batch, Local(Stocking.AddDays(RainDoc), 16), "Heavy rain all afternoon; salinity dropped.",
                (ParameterCodes.Salinity, 11m), (ParameterCodes.Temperature, 27.2m), (ParameterCodes.PH, 7.4m), (ParameterCodes.DO, 5.1m));

            for (var d = 7; d < CultureDays; d += 7)
            {
                Water(batch, Local(Stocking.AddDays(d), 5, 30), LogType.WaterQuality, d);
            }

            for (var d = 14; d < CultureDays; d += 14)
            {
                var abw = GrowthCurve(plan, d);
                var log = Log(batch, Local(Stocking.AddDays(d), 9), LogType.GrowthSampling);
                var weight = Math.Round(abw * 100m, 1);
                var abwG = IndicatorCalculator.Abw(weight, 100);
                _context.GrowthSamplingDetails.Add(new GrowthSamplingDetail { Id = log.Id, TenantId = _t, SampleCount = 100, TotalSampleWeightG = weight, AbwG = abwG });
                facts.GrowthSamples.Add(new GrowthSampleFact { Date = Stocking.AddDays(d), ObservedAtUtc = log.ObservedAtUtc, AbwG = abwG });
            }

            for (var d = 7; d < CultureDays; d += 14)
            {
                var kg = Math.Ceiling(pond.AreaM2 / 1000m) / 2m;
                var log = Log(batch, Local(Stocking.AddDays(d), 10), LogType.ChemicalApplication);
                _context.ChemicalApplicationDetails.Add(new ChemicalApplicationDetail { Id = log.Id, TenantId = _t, Reason = "Water and gut probiotic", Dosage = Math.Round(kg * 10000m / pond.AreaM2, 2), DosageUnit = "kg/ha", Method = "Activated in pond water, broadcast" });
                Move(probioticLot, log.ObservedAtUtc, StockMovementType.Usage, -kg, batch.Id, sourceLogId: log.Id);
            }

            foreach (var (d, share, cause) in new[] { (4, 0.008m, "Stress after PL stocking"), (35, 0.010m, "Molting-related losses") })
            {
                var log = Log(batch, Local(Stocking.AddDays(d), 8, 30), LogType.Mortality);
                var count = (int)Math.Round(pl * share);
                _context.MortalityDetails.Add(new MortalityDetail { Id = log.Id, TenantId = _t, Count = count, Cause = MortalityCause.Others, OtherCause = cause, Symptoms = "Weak swimming near the dike" });
                facts.Mortalities.Add(new MortalityFact { ObservedAtUtc = log.ObservedAtUtc, Count = count });
            }

            facts.CumulativeMortality = facts.Mortalities.Sum(m => m.Count);
            _context.SaveChanges();

            // ---- Total harvest at DOC 75, split between two buyers (DEC-190: no size grading) ----
            var harvestKg = Math.Round(pl * plan.Survival * plan.AbwG / 1000m, 1);
            var marketKg = Math.Round(harvestKg * 0.35m, 1);
            var mainKg = harvestKg - marketKg;
            var mainCrates = (int)Math.Ceiling(mainKg / 20m);
            var harvest = new Harvest
            {
                TenantId = _t, CreatorUserId = _techId, BatchId = batch.Id, HarvestedAtUtc = Local(HarvestDate, 3), HarvestType = HarvestType.Total, TotalKg = harvestKg,
                LotCode = HarvestLotCoder.Format(HarvestDate.Year, LotPlaces.GenSanArea, 24, 1, pond.LotNumber.Value, 1), // DEC-83: the pond's 1st harvest of 2026
                Boxes = (int)Math.Ceiling(harvestKg / 20m), AbwG = plan.AbwG, DeadAtHarvest = 40, SmoothShell = true, IntactAppendages = true, NoNecrosis = true,
                // DEC-80: a 400-piece ABW sample and a crate tally of 20 kg crates, the last one partly filled.
                // DEC-86: the main buyer's crates are weighed first; each crate later goes on its buyer's dispatch receipt.
                AbwSampleWeightG = plan.AbwG * 400m, AbwSamplePieces = 400,
                Crates = CrateTally(mainKg).Concat(CrateTally(marketKg, firstNo: mainCrates + 1)).ToList(),
            };
            harvest.Boxes = harvest.Crates.Count;
            _context.Harvests.Add(harvest);
            _lotHarvests[pond.LotNumber.Value] = 1;
            batch.Status = BatchStatus.Harvested;
            _context.SaveChanges();
            facts.Harvests.Add(new HarvestFact
            {
                Date = HarvestDate, HarvestedAtUtc = harvest.HarvestedAtUtc, IsFinal = true, TotalKg = harvestKg, AbwG = plan.AbwG,
            });

            // The processing plant takes most of it (re-weighed at the plant); the market buyer takes the rest for cash.
            // HP-01's main share is shipped to a Manila buyer (closed van to the port, then ferry); the others go to the local plant.
            // The plant prices on ABW (DEC-80): ₱300/kg at 12 g plus ₱10 for each gram above, so 15.5 g → ₱335 and 16.5 g → ₱345.
            var toManila = plan.Type == PondConstructionType.HdpeLined;
            harvest.BuyerId = (toManila ? manila : processor).Id; // DEC-81: the main buyer; the market buyer takes the rest
            harvest.WeighedBy = WeighedBy.Farm;
            var lineMain = new SaleLine { TenantId = _t, HarvestId = harvest.Id, Kg = mainKg, BuyerAcceptedKg = Math.Round(mainKg * (toManila ? 0.98m : 0.985m), 1), PricePerKg = 360m };
            if (!toManila)
            {
                lineMain.PriceMethod = PriceMethod.BaseAbw;
                lineMain.BasePricePerKg = 300m;
                lineMain.BaseAbwG = 12m;
                lineMain.StepPerG = 10m;
                lineMain.PriceAbwG = plan.AbwG;
                lineMain.PricePerKg = SaleLine.BaseAbwPrice(300m, 12m, 10m, plan.AbwG);
                lineMain.ReferencePricePerKg = lineMain.PricePerKg;
            }

            var saleMain = AddSale(toManila ? manila : processor, ++_saleNo, lineMain, "Bank transfer", HarvestDate.AddDays(toManila ? 10 : 6), transport: true, toManila);
            // The market buyer counts 55 pcs/kg: the "51–60 pcs/kg" row of the market table, ₱380.
            var row = _marketTable.Find(55m);
            var saleMarket = AddSale(market, ++_saleNo, new SaleLine
            {
                TenantId = _t, HarvestId = harvest.Id, Kg = marketKg, PricePerKg = row.PricePerKg, PriceMethod = PriceMethod.Table, PriceTableId = _marketTable.Id,
                PriceTableName = _marketTable.Name, PriceTableRowLabel = row.Label, PriceCountPerKg = 55m, ReferencePricePerKg = row.PricePerKg,
            }, "Cash", HarvestDate, transport: false);
            _context.SaveChanges();
            // DEC-86: each crate is on its buyer's dispatch receipt, so each buyer's receipt lists its own crates. HP-01's
            // sales are left without crates, as sales recorded before crates could be marked.
            if (!toManila)
            {
                foreach (var crate in harvest.Crates)
                {
                    crate.SaleId = crate.CrateNo <= mainCrates ? saleMain.Id : saleMarket.Id;
                }

                _context.SaveChanges();
            }

            // ---- After the harvest: clean and dry the pond, then close the batch the way Close Batch does ----
            var sludge = Log(batch, Local(HarvestDate.AddDays(3), 8), LogType.PostProduction, plan.Type == PondConstructionType.Earthen ? "Sludge pushed out of the pond bottom." : "Walls and floor pressure-washed.");
            _context.PostProductionDetails.Add(new PostProductionDetail { Id = sludge.Id, TenantId = _t, ActivityType = PostProductionActivity.SludgeRemoval });
            var drying = Log(batch, Local(HarvestDate.AddDays(6), 8), LogType.PostProduction, "Pond left to dry over the lean season (May to June).");
            _context.PostProductionDetails.Add(new PostProductionDetail { Id = drying.Id, TenantId = _t, ActivityType = PostProductionActivity.Drying });

            var ind = IndicatorCalculator.Compute(facts, BatchesClosed);
            batch.FinalAbwG = ind.FinalAbwG;
            batch.FinalFcr = ind.FinalFcr;
            batch.SurvivalRatePct = ind.SurvivalRatePct ?? 0m;
            batch.TotalHarvestKg = ind.TotalHarvestKg;
            batch.TotalFeedKg = ind.CumulativeFeedKg;
            batch.CultureDays = ind.CultureDays;
            batch.Status = BatchStatus.Closed;
            batch.ClosedAtUtc = Local(BatchesClosed, 10);
            batch.ClosedByUserId = _ownerId;
            _context.SaveChanges();
        }

        cycle.Status = CycleStatus.Closed;
        cycle.Outcome = CycleOutcome.Completed;
        cycle.ClosedAtUtc = Local(CycleClosed, 11);
        cycle.ClosedByUserId = _ownerId;

        // Feed left at cycle close is written off, so no stock is left behind to expire.
        foreach (var lot in lots.Append(probioticLot).Append(limeLot).Append(chlorineLot))
        {
            var balance = _context.StockMovements.Local.Where(m => m.LotId == lot.Id).Sum(m => m.Quantity);
            if (balance > 0)
            {
                Move(lot, Local(CycleClosed, 15), StockMovementType.Adjustment, -balance, null, reason: "Stock count at cycle close: remainder damaged, written off");
            }
        }

        _context.SaveChanges();
        var running = SeedRunningCycle(ponds, pls, stoNino, stoNinoHealth, feeds, probiotic);
        SeedTechnicians(running);
        SeedRunningHarvests(running, ponds);
        SeedExpiredFeedLot(feeds[0]);
        SeedReadyToStock(rdex);
        ResolveWaterAlerts();

        _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.CycleCode, Scope = "2026-02-GSH", NextValue = 2 });
        _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.CycleCode, Scope = "2026-09-SNA", NextValue = 2 });
        _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.DispatchReceipt, Scope = "2026", NextValue = _saleNo + 1 });
        // The next lot code's harvest number per pond (DEC-83): one more than the pond's harvests of 2026 so far.
        foreach (var n in Enumerable.Range(1, Plans.Length).Union(_lotHarvests.Keys))
        {
            _context.NumberSequences.Add(new NumberSequence { Id = Guid.NewGuid(), TenantId = _t, SequenceType = NumberSequenceType.HarvestLot, Scope = $"P{n}-2026", NextValue = _lotHarvests.GetValueOrDefault(n) + 1 });
        }
        _context.SaveChanges();
    }

    /// <summary>
    /// Who looks after each running batch (DEC-127): Kim has EP-01; Far has CP-01, with Kim covering their days off until three
    /// days from now; HP-01 is shared by Kim and Far as equals. The closed cycle's batches were all Kim's.
    /// </summary>
    private void SeedTechnicians(List<PondBatch> running)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8));
        foreach (var b in _context.PondBatches.Local.Where(x => x.TenantId == _t))
        {
            var code = _context.Ponds.Local.First(p => p.Id == b.PondId).PondCode;
            var people = !running.Contains(b) ? new[] { _techId } : code switch
            {
                "CP-01" => new[] { _tech2Id },
                "HP-01" => new[] { _techId, _tech2Id },
                _ => new[] { _techId },
            };
            foreach (var userId in people)
            {
                _context.BatchTechnicians.Add(new BatchTechnician { TenantId = _t, BatchId = b.Id, UserId = userId });
            }

            if (running.Contains(b) && code == "CP-01")
            {
                b.CoverUserId = _techId;
                b.CoverUntil = today.AddDays(3);
            }
        }

        _context.SaveChanges();
    }

    /// <summary>
    /// The running cycle: the same three ponds, and CP-02, prepared 1 to 11 Sep 2026 and stocked 14 Sep 2026. The three are
    /// logged up to the day before the seed date (at most DOC 89, the day before the maximum culture duration); CP-02 up to
    /// the day before its Emergency harvest. Harvests are added by <see cref="SeedRunningHarvests"/>. CP-02 is added to
    /// <paramref name="ponds"/> and its batch is the fourth one returned; before its harvest day has passed it is left out.
    /// </summary>
    private List<PondBatch> SeedRunningCycle(List<Pond> ponds, long[] pls, HatcherySource hatchery, HatcheryCertificate certificate, InventoryItem[] feeds, InventoryItem probiotic)
    {
        var batches = new List<PondBatch>();
        var stocking = RunningStocking;
        var yesterday = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8)).AddDays(-1);
        var lastDoc = RunningLastDoc();

        var plans = Plans.ToList();
        var plCounts = pls.ToList();
        var lastDocs = Plans.Select(_ => lastDoc).ToList();
        if (stocking.AddDays(EmergencyDoc) <= yesterday)
        {
            var prefix = _context.PondNamePrefixes.IgnoreQueryFilters().First(x => x.TenantId == _t && x.ShortCode == EmergencyPlan.ShortCode);
            ponds.Add(AddPond(prefix, 2, EmergencyPlan, new DateOnly(2025, 12, 1)));
            plans.Add(EmergencyPlan);
            plCounts.Add((long)(EmergencyPlan.AreaM2 * EmergencyPlan.Density));
            lastDocs.Add(EmergencyDoc - 1);
        }

        var schedules = plans.Select((p, i) => FeedSchedule(plCounts[i] * p.Survival * p.AbwG / 1000m * p.Fcr, lastDocs[i])).ToArray();
        var lots = new InventoryLot[FeedCodes.Length];
        for (var s = 0; s < FeedCodes.Length; s++)
        {
            // Enough for the days logged, plus a few packs on hand of the code in use and the codes still to come.
            var f = FeedCodes[s];
            var onHand = Stage(lastDoc + 1) <= s ? 5 * f.Pack : 0m;
            var planned = stocking.AddDays(f.FromDoc - 5);
            var date = planned <= yesterday ? planned : yesterday;
            lots[s] = Receive(feeds[s], $"{f.LotPrefix}-{date:yyMMdd}", Packs(NeedKg(schedules, s), f.Pack) + f.Pack + onHand, f.CostPhp + 2m, date);
        }

        var probioticLot = Receive(probiotic, "PB-260904", 20m, 960m, new DateOnly(2026, 9, 4));
        var (limeLot, chlorineLot) = PrepStock(new DateOnly(2026, 9, 3), plans);

        var delivery = new FryDelivery
        {
            TenantId = _t, CreatorUserId = _ownerId, HatcheryId = hatchery.Id, HatcheryBatchNumber = "DR-1187", DeliveryDate = stocking, PlAgeDays = 12,
            PlReceived = plCounts.Sum() + 4000, PlOrdered = plCounts.Sum() + 6500, CostPhp = Math.Round((plCounts.Sum() + 4000) * 0.33m, 0), // DEC-93: 2,500 fewer than the papers
            PlHealthCertificateNo = "PLHC-20260914", SfscNo = null, TransportMode = TransportMode.Truck, // the SFSC paper has not arrived yet: shows the DEC-79 warnings until it is typed in
            StockingFinishedAtUtc = Local(stocking, 11), StockingFinishedByUserId = _ownerId, ReceivedAtUtc = Local(stocking, 5),
            Notes = "Delivered by the hatchery truck from Brgy. Tuyan, Malapatan; oxygenated bags. SFSC to follow from the hatchery.",
        };
        _context.FryDeliveries.Add(delivery);
        _context.SaveChanges();
        _context.FryDeliveryShortfalls.Add(new FryDeliveryShortfall { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = delivery.Id, Reason = ShortfallReason.DeadOnArrival, Count = 1500, Note = "Dead in the bags on arrival" });
        _context.FryDeliveryShortfalls.Add(new FryDeliveryShortfall { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = delivery.Id, Reason = ShortfallReason.CountDifference, Count = 2500, Note = "Hatchery count was higher than the farm's count" });
        _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _ownerId, DeliveryId = delivery.Id, Status = FryDeliveryStatus.Ordered, ChangedAtUtc = Local(new DateOnly(2026, 9, 1), 10), Note = "Ordered by phone" });
        _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _techId, DeliveryId = delivery.Id, Status = FryDeliveryStatus.Received, ChangedAtUtc = Local(stocking, 5) });

        var cycle = new ProductionCycle { TenantId = _t, CreatorUserId = _ownerId, CycleCode = "2026-09-SNA-01", Status = CycleStatus.Active, FryDeliveryId = delivery.Id };
        _context.ProductionCycles.Add(cycle);
        _context.SaveChanges();

        for (var i = 0; i < plans.Count; i++)
        {
            var plan = plans[i];
            var pond = ponds[i];
            var pl = plCounts[i];
            var last = lastDocs[i];
            var letter = ((char)('A' + i)).ToString();

            var round = new PondPreparationRound
            {
                TenantId = _t, CreatorUserId = _techId, PondId = pond.Id, StartedAtUtc = Local(new DateOnly(2026, 9, 1), 8),
                PreparedAtUtc = Local(new DateOnly(2026, 9, 11), 15), PreparedByUserId = _techId, UsedAtUtc = Local(stocking, 7),
            };
            _context.PondPreparationRounds.Add(round);
            _context.SaveChanges();
            foreach (var (day, text) in new[]
            {
                (1, "Checked the dried pond after the lean season; repaired the inlet screen."),
                (11, "Filled to 1.3 m with filtered seawater."),
            })
            {
                _context.PondPreparationEntries.Add(new PondPreparationEntry { TenantId = _t, CreatorUserId = _techId, RoundId = round.Id, ObservedAtUtc = Local(new DateOnly(2026, 9, day), 9), Description = text });
            }

            var band = _context.DensityBands.AsNoTracking().FirstOrDefault(b => b.FarmingSystem == FarmingSystem.Intensive && b.ConstructionType == plan.Type);
            var batch = new PondBatch
            {
                TenantId = _t, CreatorUserId = _ownerId, CycleId = cycle.Id, PondId = pond.Id, PreparationRoundId = round.Id, Letter = letter, BatchCode = $"{cycle.CycleCode}-{letter}",
                Status = BatchStatus.Stocked, StockedAtUtc = Local(stocking, 7, 30).AddMinutes(i * 10), StockingDate = stocking, PondAreaM2AtStocking = pond.AreaM2,
                PlCountStocked = pl, DeadAtStocking = 120, AcclimationMinutes = 60, InitialSurvivalEstimatePct = 95,
                FarmingSystemAtStocking = FarmingSystem.Intensive, ConstructionTypeAtStocking = plan.Type, DensityFlag = band?.Judge(plan.Density),
                HatcheryCertificationStatusAtStocking = hatchery.DescribeCertification(certificate, stocking),
                TargetHarvestAbwG = plan.TargetAbwG, MaxCultureDays = MaxCultureDays,
            };
            _context.PondBatches.Add(batch);
            batches.Add(batch);
            _context.SaveChanges();
            PrepApplications(round, batch.Id, pond.AreaM2, plan.Type, Local(new DateOnly(2026, 9, 5), 9), Local(new DateOnly(2026, 9, 11), 14), limeLot, chlorineLot, probioticLot);

            Water(batch, Local(stocking.AddDays(-1), 16), LogType.PreStockingWaterQuality, 0);
            foreach (var (doc, kg) in schedules[i])
            {
                // Scenarios for the dashboard (DEC-96): EP-01 has two feedings not entered four days ago (Catch up on entry);
                // CP-01 skipped its last feeding six days ago for molting (Not fed with a reason, not a gap).
                var gap = pond.PondCode == "EP-01" && doc == last - 3 ? 3 : (int?)null;
                var molt = pond.PondCode == "CP-01" && doc == last - 5 ? 4 : (int?)null;
                FeedDay(batch, stocking.AddDays(doc), doc, lots, kg, molt, "Molting", gap);
            }

            for (var d = 7; d <= last; d += 7)
            {
                // No later reading for HP-01 after its low-DO morning below, so that alert stays open (DEC-150).
                if (pond.PondCode == "HP-01" && d >= last - 1)
                {
                    continue;
                }

                Water(batch, Local(stocking.AddDays(d), 5, 30), LogType.WaterQuality, d);
            }

            for (var d = 14; d <= last; d += 14)
            {
                var abw = GrowthCurve(plan, d);
                var log = Log(batch, Local(stocking.AddDays(d), 9), LogType.GrowthSampling);
                var weight = Math.Round(abw * 100m, 1);
                var isLast = d + 14 > last;
                // From DOC 42 the ABW is written straight in, as the farm's logbook does (DEC-97); before, from a 100-piece sample.
                var typed = d >= 42;
                _context.GrowthSamplingDetails.Add(new GrowthSamplingDetail
                {
                    Id = log.Id, TenantId = _t, SampleCount = typed ? null : 100, TotalSampleWeightG = typed ? null : weight,
                    AbwG = typed ? abw : IndicatorCalculator.Abw(weight, 100),
                    EstimatedSurvivalPct = isLast ? Math.Round(100m - (100m - plan.Survival * 100m) * d / CultureDays, 0) : null,
                });
            }

            // Harvest check (DEC-147): from DOC 74, EP-01 and HP-01 are sampled on the last logged day and have reached their
            // target ABW, so the dashboard lists them as ready. CP-01 is still below its target and is projected from growth.
            if (pond.PondCode is "EP-01" or "HP-01" && last >= 74 && last % 14 != 0)
            {
                var log = Log(batch, Local(stocking.AddDays(last), 9), LogType.GrowthSampling, "Sample ahead of the harvest.");
                _context.GrowthSamplingDetails.Add(new GrowthSamplingDetail { Id = log.Id, TenantId = _t, AbwG = GrowthCurve(plan, last) });
            }

            for (var d = 7; d <= last; d += 14)
            {
                var kg = Math.Ceiling(pond.AreaM2 / 1000m) / 2m;
                var log = Log(batch, Local(stocking.AddDays(d), 10), LogType.ChemicalApplication);
                _context.ChemicalApplicationDetails.Add(new ChemicalApplicationDetail { Id = log.Id, TenantId = _t, Reason = "Water and gut probiotic", Dosage = Math.Round(kg * 10000m / pond.AreaM2, 2), DosageUnit = "kg/ha", Method = "Activated in pond water, broadcast" });
                Move(probioticLot, log.ObservedAtUtc, StockMovementType.Usage, -kg, batch.Id, sourceLogId: log.Id);
            }

            foreach (var (d, share, cause) in new[] { (4, 0.008m, "Stress after PL stocking"), (35, 0.010m, "Molting-related losses") })
            {
                if (d <= last)
                {
                    var log = Log(batch, Local(stocking.AddDays(d), 8, 30), LogType.Mortality);
                    _context.MortalityDetails.Add(new MortalityDetail { Id = log.Id, TenantId = _t, Count = (int)Math.Round(pl * share), Cause = MortalityCause.Others, OtherCause = cause, Symptoms = "Weak swimming near the dike" });
                }
            }

            // Pond activity (DEC-91): the farm changes about a fifth of the water every two days.
            for (var d = Math.Max(1, last - 9); d <= last; d += 2)
            {
                var log = Log(batch, Local(stocking.AddDays(d), 7), LogType.PondActivity, "About 20% of the water changed");
                _context.PostProductionDetails.Add(new PostProductionDetail { Id = log.Id, TenantId = _t, ActivityType = PostProductionActivity.WaterExchange });
            }

            if (pond.PondCode == "HP-01" && lastDoc >= 10)
            {
                // "Act today" (DEC-96): a low dawn DO two days ago and a high-mortality morning three days ago.
                Readings(batch, Local(stocking.AddDays(lastDoc - 1), 5, 15), "Low DO at dawn after a cloudy night; the spare aerator was turned on.",
                    (ParameterCodes.DO, 3.1m), (ParameterCodes.Salinity, 19m), (ParameterCodes.Temperature, 28.6m));
                var log = Log(batch, Local(stocking.AddDays(lastDoc - 2), 6, 45), LogType.Mortality, "Collected along the dike and at the feeding trays.");
                _context.MortalityDetails.Add(new MortalityDetail
                {
                    Id = log.Id, TenantId = _t, Count = (int)Math.Round(pl * 0.013m), Cause = MortalityCause.WaterQuality, IsHighMortality = true,
                    Symptoms = "Shrimp at the surface at dawn", ResponseAction = "Spare aerator on; feeding reduced for the day",
                });
            }

            // Water-quality alerts in each state (DEC-150). Open: HP-01's low DO above. Action taken: CP-01's high pH
            // yesterday. Resolved: EP-01's low salinity, cleared by the next weekly reading.
            if (pond.PondCode == "CP-01" && last >= 10)
            {
                var high = Readings(batch, Local(stocking.AddDays(last), 16), "pH high in the afternoon after a bright day.", (ParameterCodes.PH, 9.2m));
                ActionTaken(high, Local(stocking.AddDays(last), 16, 30), "Changed about 20% of the water and stopped liming; check again at dawn.");
            }

            if (pond.PondCode == "EP-01" && last >= 10)
            {
                var low = Readings(batch, Local(stocking.AddDays(last - 8), 16), "Salinity low after rain.", (ParameterCodes.Salinity, 13m));
                ActionTaken(low, Local(stocking.AddDays(last - 8), 17), "Drained the fresh surface water and let in seawater.");

                // A mistyped entry, voided by the Owner with a reason and recorded again (DEC-150).
                var at = Local(stocking.AddDays(last - 3), 15);
                var mistyped = Readings(batch, at, null, (ParameterCodes.DO, 0.5m));
                Readings(batch, at, "Recorded again after the mistyped entry was voided.", (ParameterCodes.DO, 5.0m));
                _context.SaveChanges();
                mistyped.VoidReason = "Typed 0.5 instead of 5.0";
                mistyped.IsDeleted = true;
                mistyped.DeletionTime = at.AddHours(1);
                mistyped.DeleterUserId = _ownerId;
            }

            _context.SaveChanges();
        }

        return batches;
    }

    private const int OutageDoc = 40;
    private const int RainDoc = 52;

    private static readonly DateOnly RunningStocking = new(2026, 9, 14);

    /// <summary>The last day of culture the running cycle is logged to: yesterday, at most the day before the maximum.</summary>
    private static int RunningLastDoc()
    {
        var yesterday = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8)).AddDays(-1);
        return Math.Clamp(yesterday.DayNumber - RunningStocking.DayNumber, 0, MaxCultureDays - 1);
    }

    /// <summary>The sample's ABW (g) on a day of culture: the plan's ABW at day 75, rising along the same curve before and after.</summary>
    private static decimal GrowthCurve(PondPlan plan, int doc) =>
        Math.Max(0.05m, Math.Round(plan.AbwG * (decimal)Math.Pow((double)doc / CultureDays, 1.8), 2));

    /// <summary>A pond with its "created" history entry, as saved by the pond form (DEC-139: area is length times width).</summary>
    private Pond AddPond(PondNamePrefix prefix, int number, PondPlan plan, DateOnly createdOn)
    {
        var earthen = plan.Type == PondConstructionType.Earthen;
        var pond = new Pond
        {
            TenantId = _t, CreatorUserId = _ownerId, CreationTime = Local(createdOn, 9), PrefixId = prefix.Id, Number = number, PondCode = PondNaming.FormatCode(plan.ShortCode, number),
            LotNumber = ++_pondLotNo, LengthM = plan.LengthM, WidthM = plan.WidthM, AreaM2 = plan.AreaM2, MaxDepthM = earthen ? 1.6m : 1.8m, ConstructionType = plan.Type,
            InletType = "PVC pipe with 300-micron filter bag", OutletType = earthen ? "Monk with gate boards" : "Central drain with standpipe",
            AerationSystem = earthen ? "Paddlewheel x4, 1 hp each" : "Paddlewheel x2 and a 1 hp air blower with diffuser lines",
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

    private ProductionLog Readings(PondBatch batch, DateTime at, string notes, params (string Code, decimal Value)[] readings)
    {
        var log = Log(batch, at, LogType.WaterQuality, notes);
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

    /// <summary>
    /// Resolves each out-of-range reading with the first later in-range reading of the same batch and parameter, leaving
    /// voided entries out, as <c>WaterQualityAlertLifecycle</c> does when an entry is saved (DEC-150). Without this, every
    /// seeded alert, including the closed cycle's, would show as still active.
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
            if (followUp == null && measurement.ResolvedAtUtc != null)
            {
                continue; // closed with its batch (DEC-200)
            }

            measurement.ResolvedAtUtc = followUp?.ObservedAtUtc;
            measurement.ResolutionLogId = followUp?.Id;
            measurement.ResolvedByUserId = followUp?.CreatorUserId;
        }

        _context.SaveChanges();
    }

    /// <summary>A feed lot past its expiry with stock left: Inventory shows it, and the feeding sheet does not offer it.</summary>
    private void SeedExpiredFeedLot(InventoryItem feed)
    {
        // After the closed cycle's stock count, and 180 days of shelf life that ran out at the end of October.
        Receive(feed, "FM-260504", 5m, 120m, new DateOnly(2026, 5, 4));
    }

    /// <summary>
    /// Ready for the user to try "Stock a batch": two new ponds (EP-02 earthen, HP-02 HDPE-lined) prepared and marked Prepared,
    /// and a fry delivery from RDEX received on the seed date that has not been stocked yet (no cycle). The Shrimp Fry Source
    /// Certificate number is left blank, so stocking shows the DEC-79 warning unless it is typed in first.
    /// </summary>
    private void SeedReadyToStock(HatcherySource hatchery)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8));
        var readyPlans = new[] { Plans[0], Plans[2] };
        var (limeLot, chlorineLot) = PrepStock(today.AddDays(-13), readyPlans);
        var probioticLot = Receive(_context.InventoryItems.Local.First(x => x.Code == "PB" && x.TenantId == _t), $"PB-{today.AddDays(-13):yyMMdd}", 5m, 980m, today.AddDays(-13));
        foreach (var plan in readyPlans)
        {
            var prefix = _context.PondNamePrefixes.IgnoreQueryFilters().First(x => x.TenantId == _t && x.ShortCode == plan.ShortCode);
            var earthen = plan.Type == PondConstructionType.Earthen;
            var pond = AddPond(prefix, 2, plan, today.AddDays(-25));

            var round = new PondPreparationRound
            {
                TenantId = _t, CreatorUserId = _techId, PondId = pond.Id, StartedAtUtc = Local(today.AddDays(-12), 8),
                PreparedAtUtc = Local(today.AddDays(-2), 15), PreparedByUserId = _techId,
            };
            _context.PondPreparationRounds.Add(round);
            _context.SaveChanges();
            foreach (var (offset, text) in new[]
            {
                (-12, earthen ? "Drained the new pond; drying started." : "Checked the new liner for leaks and scrubbed it."),
                (-2, "Filled to 1.3 m with filtered seawater."),
            })
            {
                _context.PondPreparationEntries.Add(new PondPreparationEntry { TenantId = _t, CreatorUserId = _techId, RoundId = round.Id, ObservedAtUtc = Local(today.AddDays(offset), 9), Description = text });
            }

            // Not stocked yet: the stock is on no batch until stocking charges it (DEC-201).
            PrepApplications(round, null, pond.AreaM2, plan.Type, Local(today.AddDays(-8), 9), Local(today.AddDays(-2), 14), limeLot, chlorineLot, probioticLot);
        }

        // 300,000 PL for the two ponds at the intensive densities (85 and 130 PL/m2), plus about 1% extra from the hatchery.
        var delivery = new FryDelivery
        {
            TenantId = _t, CreatorUserId = _ownerId, HatcheryId = hatchery.Id, HatcheryBatchNumber = $"RDX-B{today:MMdd}", DeliveryDate = today, PlAgeDays = 12,
            PlReceived = 303000, PlOrdered = 300000, CostPhp = Math.Round(303000 * 0.34m, 0),
            ReceivedAtUtc = Local(today, 0, 30),
            Notes = "Delivered by the hatchery truck from Bawing; oxygenated bags. Planned for EP-02 (170,000 PL) and HP-02 (130,000 PL). Shrimp Fry Source Certificate to follow.",
        };
        _context.FryDeliveries.Add(delivery);
        _context.SaveChanges();
        // Logged at the gate (DEC-131): one step, Received, with the farm's count.
        _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = _techId, DeliveryId = delivery.Id, Status = FryDeliveryStatus.Received, ChangedAtUtc = Local(today, 0, 30), Note = "Recorded at arrival" });
        _context.SaveChanges();
        SeedDeliverySteps(hatchery, today);
    }

    /// <summary>
    /// One delivery at each other step (DEC-131), from a second hatchery: an order not here yet, one on the road, an order
    /// the hatchery cancelled, and fry refused at the gate. None has a farm count, so none can be stocked, and none has a
    /// delivery receipt number, which is recorded when fry are received.
    /// </summary>
    private void SeedDeliverySteps(HatcherySource hatchery, DateOnly today)
    {
        var steps = new (DateOnly Expected, long Ordered, (FryDeliveryStatus Status, DateTime At, string Note, bool ByTech)[] History)[]
        {
            (today.AddDays(6), 250000, new[] { (FryDeliveryStatus.Ordered, Local(today.AddDays(-2), 10), "Order recorded", false) }),
            (today, 180000, new[] { (FryDeliveryStatus.Ordered, Local(today.AddDays(-7), 9), "Order recorded; due today", false) }),
            (today.AddDays(-20), 200000, new[]
            {
                (FryDeliveryStatus.Ordered, Local(today.AddDays(-30), 10), "Order recorded", false),
                (FryDeliveryStatus.Cancelled, Local(today.AddDays(-22), 14), "Hatchery had no PL12 of this size; reordered", false),
            }),
            (today.AddDays(-15), 220000, new[]
            {
                (FryDeliveryStatus.Ordered, Local(today.AddDays(-25), 10), "Order recorded", false),
                (FryDeliveryStatus.Rejected, Local(today.AddDays(-15), 5), "Weak and uneven fry; failed the stress test at the gate", true),
            }),
        };
        foreach (var (expected, ordered, history) in steps)
        {
            var d = new FryDelivery
            {
                TenantId = _t, CreatorUserId = _ownerId, HatcheryId = hatchery.Id, DeliveryDate = expected, PlAgeDays = 12,
                PlOrdered = ordered, CostPhp = Math.Round(ordered * 0.34m, 0),
            };
            _context.FryDeliveries.Add(d);
            _context.SaveChanges();
            foreach (var (status, at, note, byTech) in history)
            {
                _context.FryDeliveryStatusChanges.Add(new FryDeliveryStatusChange { TenantId = _t, CreatorUserId = byTech ? _techId : _ownerId, DeliveryId = d.Id, Status = status, ChangedAtUtc = at, Note = note });
            }
        }

        _context.SaveChanges();
    }

    /// <summary>The farm's documents (test numbers), Documents page (DEC-176): all current, the barangay clearance expiring in three weeks.</summary>
    private void SeedPermits()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8));
        var presets = _context.DocumentPresets.IgnoreQueryFilters().Where(p => p.TenantId == _t).ToList();
        void Doc(string preset, string number, DateOnly issued, DateOnly? expires)
        {
            var p = presets.First(x => x.Name == preset);
            _context.ComplianceDocuments.Add(new ComplianceDocument
            {
                Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, CategoryId = p.CategoryId, PresetId = p.Id, Title = p.Name, DocumentNumber = number,
                IssuingAgency = p.DefaultIssuingAgency, IssueDate = issued, ExpiryDate = expires,
            });
        }

        Doc("BFAR Fishpond / Aquafarm Registration", "BFAR-R12-FP-TEST-0107", new DateOnly(2025, 11, 20), new DateOnly(2028, 11, 19));
        Doc("BFAR Shrimp Grow-out Farm Certification (GAqP)", "BFAR-GAQP-TEST-0031", new DateOnly(2025, 12, 10), new DateOnly(2028, 12, 9));
        Doc("Mayor's / Business Permit", "BP-TEST-2026-1184", new DateOnly(2026, 1, 15), new DateOnly(2026, 12, 31));
        Doc("Barangay Business Clearance", "BBC-TEST-2026-0412", new DateOnly(2026, 1, 10), today.AddDays(21)); // "Admin and supply": expiring soon
        Doc("Environmental Compliance Certificate (ECC)", "ECC-R12-TEST-2025-0219", new DateOnly(2025, 10, 30), null);
        Doc("BIR Certificate of Registration (Form 2303)", "BIR-TEST-412-778-905", new DateOnly(2025, 10, 5), null);
        _context.SaveChanges();
    }

    /// <summary>
    /// The partner farm's feeds by day of culture (DEC-61, C-06), from its logbook and the Nu Ri feeding guide:
    /// Uni-President Nu Ri N310 to N315 (10 kg sacks up to N312, 20 kg sacks for N313–N315). Costs are placeholders (PHP per kg).
    /// </summary>
    private static readonly (string Brand, string Product, string Type, decimal Pack, int FromDoc, string LotPrefix, decimal CostPhp)[] FeedCodes =
    {
        ("Uni-President", "Nu Ri N310", "Starter", 10m, 1, "N310", 110m),
        ("Uni-President", "Nu Ri N311", "Starter", 10m, 8, "N311", 105m),
        ("Uni-President", "Nu Ri N312", "Grower", 10m, 15, "N312", 100m),
        ("Uni-President", "Nu Ri N313", "Grower", 20m, 21, "N313", 92m),
        ("Uni-President", "Nu Ri N314", "Finisher", 20m, 41, "N314", 86m),
        ("Uni-President", "Nu Ri N315", "Finisher", 20m, 61, "N315", 80m),
    };

    /// <summary>Days at the start of each new code when it is mixed half and half with the previous code, as the farm does.</summary>
    private const int MixDays = 2;

    /// <summary>The feed code in use on a day of culture (index into <see cref="FeedCodes"/>).</summary>
    private static int Stage(int doc)
    {
        var s = 0;
        while (s + 1 < FeedCodes.Length && FeedCodes[s + 1].FromDoc <= doc) s++;
        return s;
    }

    /// <summary>A feeding's kilograms by feed code: the code in use, or half and half with the previous code while mixing.</summary>
    private static List<(int Stage, decimal Kg)> Split(int doc, decimal kg)
    {
        var s = Stage(doc);
        var half = Math.Round(kg / 2, 1);
        if (s == 0 || doc >= FeedCodes[s].FromDoc + MixDays || half <= 0)
        {
            return new List<(int, decimal)> { (s, kg) };
        }

        return new List<(int, decimal)> { (s - 1, half), (s, kg - half) };
    }

    /// <summary>Kilograms of one feed code the schedules use, split the way <see cref="FeedDay"/> splits them.</summary>
    private static decimal NeedKg(IEnumerable<List<(int Doc, decimal Kg)>> schedules, int stage) =>
        schedules.Sum(x => x.Sum(d => Portions(d.Kg).SelectMany(p => Split(d.Doc, p)).Where(p => p.Stage == stage).Sum(p => p.Kg)));

    private static decimal Packs(decimal kg, decimal pack) => Math.Ceiling(kg / pack) * pack;

    private static List<(int Doc, decimal Kg)> FeedSchedule(decimal totalKg, int lastDoc = CultureDays - 1)
    {
        // The total is shared out over the 75-day plan; days logged past it carry on along the same curve.
        var sum = Enumerable.Range(1, CultureDays - 1).Sum(d => Math.Pow(d, 1.4));
        return Enumerable.Range(1, lastDoc).Select(d => (d, Math.Max(0.5m, Math.Round(totalKg * (decimal)(Math.Pow(d, 1.4) / sum), 1)))).ToList();
    }

    private InventoryLot Receive(InventoryItem item, string lotNumber, decimal qty, decimal cost, DateOnly date)
    {
        var lot = new InventoryLot { TenantId = _t, CreatorUserId = _ownerId, ItemId = item.Id, LotNumber = lotNumber, ReceivedDate = date, ExpiryDate = date.AddDays(180), Supplier = "Feed Dealer (test)", UnitCost = cost };
        _context.InventoryLots.Add(lot);
        _context.SaveChanges();
        Move(lot, Local(date, 9), StockMovementType.Receipt, qty, null, reason: "Stock received (seed)");
        return lot;
    }

    private InventoryItem _lime;
    private InventoryItem _chlorine;

    /// <summary>Lime and calcium hypochlorite bought for one round of pond preparation, in whole packs (DEC-201).</summary>
    private (InventoryLot Lime, InventoryLot Chlorine) PrepStock(DateOnly date, IEnumerable<PondPlan> plans)
    {
        var list = plans.ToList();
        var limeKg = list.Where(p => p.Type == PondConstructionType.Earthen).Sum(p => LimeKg(p.LengthM * p.WidthM));
        var chlorineKg = list.Where(p => p.Type != PondConstructionType.Earthen).Sum(p => ChlorineKg(p.LengthM * p.WidthM));
        var lime = Receive(_lime, $"AL-{date:yyMMdd}", Math.Max(25m, Math.Ceiling(limeKg / 25m) * 25m), 12m, date);
        var chlorine = Receive(_chlorine, $"CH-{date:yyMMdd}", Math.Max(25m, Math.Ceiling(chlorineKg / 25m) * 25m), 165m, date);
        return (lime, chlorine);
    }

    /// <summary>About 1.5 t of agricultural lime a hectare on the dry bottom of an earthen pond.</summary>
    private static decimal LimeKg(decimal areaM2) => Math.Round(areaM2 * 0.15m / 5m) * 5m;

    /// <summary>30 ppm calcium hypochlorite in 1.3 m of water.</summary>
    private static decimal ChlorineKg(decimal areaM2) => Math.Round(areaM2 * 1.3m * 0.03m, 1);

    /// <summary>
    /// A preparation round's applications (DEC-201): lime or chlorine, then probiotic after filling. The usage carries the
    /// entry; once the pond is stocked it also carries the batch, as stocking does in the app.
    /// </summary>
    private void PrepApplications(PondPreparationRound round, Guid? batchId, decimal areaM2, PondConstructionType type, DateTime treatAt, DateTime probioticAt,
        InventoryLot lime, InventoryLot chlorine, InventoryLot probiotic)
    {
        if (type == PondConstructionType.Earthen)
        {
            PrepApply(round, batchId, treatAt, PreparationPurpose.Liming, "Broadcast on the dry pond bottom, then tilled.", lime, LimeKg(areaM2));
        }
        else
        {
            PrepApply(round, batchId, treatAt, PreparationPurpose.Disinfection, "30 ppm in the filled pond; drained and rinsed after two days.", chlorine, ChlorineKg(areaM2));
        }

        PrepApply(round, batchId, probioticAt, PreparationPurpose.Probiotic, "Activated in pond water, broadcast after filling.", probiotic, Math.Ceiling(areaM2 / 1000m) / 2m);
    }

    private void PrepApply(PondPreparationRound round, Guid? batchId, DateTime at, PreparationPurpose purpose, string note, InventoryLot lot, decimal qty)
    {
        var entry = new PondPreparationEntry
        {
            TenantId = _t, CreatorUserId = _techId, RoundId = round.Id, ObservedAtUtc = at, Kind = PreparationEntryKind.Application, Purpose = purpose, Description = note,
        };
        _context.PondPreparationEntries.Add(entry);
        _context.SaveChanges();
        _context.StockMovements.Add(new StockMovement
        {
            TenantId = _t, CreatorUserId = _techId, LotId = lot.Id, MovementDateUtc = at, Type = StockMovementType.Usage, Quantity = -qty, UnitCost = lot.UnitCost,
            BatchId = batchId, PreparationEntryId = entry.Id,
        });
    }

    private void Move(InventoryLot lot, DateTime at, StockMovementType type, decimal qty, Guid? batchId, Guid? sessionId = null, Guid? sourceLogId = null, string reason = null) =>
        _context.StockMovements.Add(new StockMovement
        {
            TenantId = _t, CreatorUserId = type == StockMovementType.Usage ? _techId : _ownerId, LotId = lot.Id, MovementDateUtc = at, Type = type, Quantity = qty, UnitCost = lot.UnitCost,
            BatchId = batchId, FeedingSessionId = sessionId, SourceLogId = sourceLogId, Reason = reason,
        });

    /// <summary>The partner farm's schedule (DEC-61): four feedings at 6 AM, 10 AM, 2 PM and 6 PM.</summary>
    private static readonly int[] FeedingHours = { 6, 10, 14, 18 };

    /// <summary>A day's kilograms split evenly over the four feedings (the last takes the rounding).</summary>
    private static List<decimal> Portions(decimal kg)
    {
        var each = Math.Round(kg / FeedingHours.Length, 1);
        return Enumerable.Range(1, FeedingHours.Length).Select(n => n == FeedingHours.Length ? kg - each * (FeedingHours.Length - 1) : each).ToList();
    }

    /// <summary>
    /// One day's feeding split evenly over the four feedings, as the farm's logbook does; on the first days of a new feed
    /// code each feeding mixes it with the previous code. From <paramref name="notFedFrom"/> on, the feedings are saved as
    /// Not fed (no stock drawn). Returns the kilograms fed.
    /// </summary>
    private decimal FeedDay(PondBatch batch, DateOnly day, int doc, InventoryLot[] lots, decimal kg, int? notFedFrom = null,
        string notFedNote = "Heavy rain and strong wind; feeding skipped", int? blankFrom = null)
    {
        var portions = Portions(kg);
        var fed = 0m;
        for (var n = 1; n <= FeedingHours.Length; n++)
        {
            if (blankFrom.HasValue && n >= blankFrom.Value)
            {
                // Not entered at all: a gap for "Catch up on entry" (DEC-50), not a Not fed.
                continue;
            }

            if (notFedFrom.HasValue && n >= notFedFrom.Value)
            {
                _context.FeedingSessions.Add(new FeedingSession
                {
                    Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _techId, BatchId = batch.Id, FeedDate = day, Session = n,
                    Status = FeedingStatus.NotFed, Notes = notFedNote, ClientRequestId = Guid.NewGuid(),
                });
                continue;
            }

            fed += FeedSession(batch, day, n, Split(doc, portions[n - 1]).Select(p => (lots[p.Stage], p.Kg)).ToList());
        }

        return fed;
    }

    private decimal FeedSession(PondBatch batch, DateOnly day, int feedingNo, List<(InventoryLot Lot, decimal Kg)> lines)
    {
        var hour = FeedingHours[feedingNo - 1];
        var session = new FeedingSession
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _techId, BatchId = batch.Id, FeedDate = day, Session = feedingNo, Status = FeedingStatus.Fed,
            FedAtTime = $"{hour:00}:00", ClientRequestId = Guid.NewGuid(),
        };
        _context.FeedingSessions.Add(session);
        foreach (var (lot, kg) in lines.Where(l => l.Kg > 0))
        {
            Move(lot, Local(day, hour), StockMovementType.Usage, -kg, batch.Id, session.Id);
        }

        return lines.Sum(l => l.Kg);
    }

    private ProductionLog Log(PondBatch batch, DateTime at, LogType type, string notes = null)
    {
        var log = new ProductionLog { Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _techId, BatchId = batch.Id, PondId = batch.PondId, LogType = type, ObservedAtUtc = at, Notes = notes, ClientRequestId = Guid.NewGuid() };
        _context.ProductionLogs.Add(log);
        return log;
    }

    /// <summary>Temperature, salinity, pH and DO; TAN, nitrite and alkalinity every fourth week.</summary>
    private void Water(PondBatch batch, DateTime at, LogType type, int doc)
    {
        var log = Log(batch, at, type);
        var readings = new List<(string Code, decimal Value)>
        {
            (ParameterCodes.Temperature, 28.4m + doc % 5 * 0.3m), (ParameterCodes.Salinity, 18m + doc % 4), (ParameterCodes.PH, 7.9m + doc % 3 * 0.1m), (ParameterCodes.DO, 5.0m + doc % 4 * 0.3m),
        };
        if (doc > 0 && doc % 28 == 0)
        {
            readings.Add((ParameterCodes.Tan, 0.4m));
            readings.Add((ParameterCodes.Nitrite, 0.1m));
            readings.Add((ParameterCodes.Alkalinity, 140m));
        }

        foreach (var (code, value) in readings)
        {
            var p = _parameters[code];
            _context.WaterQualityMeasurements.Add(new WaterQualityMeasurement { Id = Guid.NewGuid(), TenantId = _t, LogId = log.Id, ParameterCode = code, Value = value, UnitCode = p.UnitCode, IsOutOfRange = p.IsOutOfOptimalRange(value), Side = p.SideOf(value) });
        }
    }

    /// <summary>
    /// 20 kg banyeras with the remainder in the last one, numbered in weighing order from <paramref name="firstNo"/> (DEC-80).
    /// </summary>
    private List<HarvestCrate> CrateTally(decimal totalKg, int firstNo = 1)
    {
        var crates = new List<HarvestCrate>();
        var left = totalKg;
        while (left > 0)
        {
            var kg = Math.Min(20m, left);
            crates.Add(new HarvestCrate { TenantId = _t, CrateNo = firstNo + crates.Count, Kg = kg, ContainerTypeId = _banyera.Id, ContainerName = _banyera.Name });
            left -= kg;
        }

        return crates;
    }

    private Sale AddSale(Buyer buyer, int number, SaleLine line, string method, DateOnly paidOn, bool transport, bool interIsland = false)
    {
        var sale = new Sale
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, BuyerId = buyer.Id, SaleDate = HarvestDate, DispatchReceiptNo = $"DR-2026-{number:0000}",
            PaymentTerms = paidOn > HarvestDate ? (interIsland ? "Net 10 days" : "Net 7 days") : "Cash on delivery", DueDate = paidOn > HarvestDate ? HarvestDate.AddDays(interIsland ? 10 : 7) : null,
            Destination = buyer.Address, Lines = new List<SaleLine> { line },
        };
        sale.Payments.Add(new SalePayment { TenantId = _t, CreatorUserId = _ownerId, PaidOn = paidOn, Amount = line.Amount, Method = method });
        if (transport)
        {
            sale.Transporter = interIsland ? "Closed van to Makar Wharf, then RoRo ferry to Manila (test)" : "Farm truck";
            sale.DriverName = "R. Santos (test)";
            sale.PlateNo = "TST 1234";
            sale.LoadedAtUtc = Local(HarvestDate, 5);
            sale.TemperatureNote = interIsland ? "Packed in ice, 0–2 °C, re-iced at the port; about two days in transit" : "Ice slurry, 0–2 °C in insulated boxes";
        }

        _context.Sales.Add(sale);
        return sale;
    }

    /// <summary>
    /// Harvests of the running cycle, so every harvest and sales screen has something to show (DEC-80 to DEC-86, DEC-140 to
    /// DEC-142). Each is seeded only once its day has passed (the cycle is logged up to yesterday).
    /// <list type="bullet">
    /// <item>EP-01, Partial, DOC 52: crates split between two buyers with each sale's crates marked, a crate kept for
    /// staff use; the processor on the Base 10 scheme (below the base ABW) and paid half, now overdue; the market buyer from
    /// her price table, paid cash. Sold.</item>
    /// <item>CP-01, Partial, DOC 55: the processor's tubs weighed with the tub on the buyer's scale; four of five sold on credit
    /// (unpaid, not yet due), one entered twice and voided. Partly sold, one tub left to sell, follow-up due.</item>
    /// <item>HP-01, Partial, DOC 57: weighed as a total only, no buyer yet, a quality remark, its ABW not used for
    /// biomass, and a disinfectant whose withdrawal period had not ended at harvest (the lot trace warns). Unsold, follow-up
    /// due. From DOC 74 HP-01 is also treated again the day before the last logged day.</item>
    /// <item>CP-02, Emergency (poor water), DOC 63, no shrimp left: the batch is Harvested and waits for Close Batch; partly
    /// sold and partly paid (overdue), some spoiled, the rest due for follow-up.</item>
    /// <item>CP-01, Partial, DOC 72 (seeded after DOC 74): its ABW used for biomass; two sales on different days, some given
    /// away, the rest with a chosen follow-up day still to come.</item>
    /// <item>HP-01, Emergency (disease concern), two days before the last logged day (from DOC 74), shrimp left: the batch
    /// stays Stocked; partly sold, the rest followed up after the farm's period.</item>
    /// </list>
    /// </summary>
    private void SeedRunningHarvests(List<PondBatch> batches, List<Pond> ponds)
    {
        var stocking = RunningStocking;
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8));
        var yesterday = today.AddDays(-1);
        var lastDoc = RunningLastDoc();

        Harvest NewHarvest(int i, int doc, int hour, decimal abwG, int samplePieces)
        {
            var pond = ponds[i];
            var lotNo = pond.LotNumber.Value;
            var n = _lotHarvests[lotNo] = _lotHarvests.GetValueOrDefault(lotNo) + 1;
            var day = stocking.AddDays(doc);
            return new Harvest
            {
                TenantId = _t, CreatorUserId = _techId, BatchId = batches[i].Id, HarvestedAtUtc = Local(day, hour), HarvestType = HarvestType.Partial,
                LotCode = HarvestLotCoder.Format(day.Year, LotPlaces.GenSanArea, 24, 1, lotNo, n),
                AbwG = abwG, AbwSampleWeightG = Math.Round(abwG * samplePieces, 0), AbwSamplePieces = samplePieces,
                SmoothShell = true, IntactAppendages = true, NoNecrosis = true,
            };
        }

        // Weighed as a total on the farm's scale, no quality checks.
        Harvest NewTotalOnlyHarvest(int i, int doc, int hour, decimal abwG, decimal kg, int boxes)
        {
            var h = NewHarvest(i, doc, hour, abwG, 300);
            h.SmoothShell = h.IntactAppendages = h.NoNecrosis = null;
            h.WeighedBy = WeighedBy.Farm;
            h.TotalKg = kg;
            h.Boxes = boxes;
            return h;
        }

        Sale NewSale(Buyer buyer, DateOnly date, string terms, DateOnly? due, params SaleLine[] lines) => new()
        {
            Id = Guid.NewGuid(), TenantId = _t, CreatorUserId = _ownerId, BuyerId = buyer.Id, SaleDate = date, DispatchReceiptNo = $"DR-{date:yyyy}-{++_saleNo:0000}",
            PaymentTerms = terms, DueDate = due, Lines = lines.ToList(),
        };

        // A line of the harvest priced on the Base 10 scheme, with the terms copied onto it (DEC-141).
        SaleLine Base10Line(Harvest h, decimal kg)
        {
            var price = SaleLine.BaseAbwPrice(Base10Price, Base10AbwG, Base10StepPerG, h.AbwG.Value);
            return new SaleLine
            {
                TenantId = _t, HarvestId = h.Id, Kg = kg, PricePerKg = price, PriceMethod = PriceMethod.BaseAbw,
                BasePricePerKg = Base10Price, BaseAbwG = Base10AbwG, StepPerG = Base10StepPerG, PriceAbwG = h.AbwG, ReferencePricePerKg = price,
            };
        }

        SalePayment Paid(DateOnly on, decimal amount, string method, string note = null) =>
            new() { TenantId = _t, CreatorUserId = _ownerId, PaidOn = on, Amount = amount, Method = method, Note = note };

        // ---- EP-01, DOC 52: split between two buyers, crates marked per sale ----
        if (stocking.AddDays(52) <= yesterday)
        {
            var day = stocking.AddDays(52);
            var h = NewHarvest(0, 52, 4, 8.0m, 300);
            h.BuyerId = _processor.Id;
            h.WeighedBy = WeighedBy.Farm;
            h.UseHarvestAbwForBiomass = true;
            // Crates 1–6 (114 kg) go to the processor, 7–9 (60 kg) to the market; crate 10 (6 kg) is kept for the staff.
            h.Crates = CrateTally(114m).Concat(CrateTally(60m, firstNo: 7)).ToList();
            h.Crates.Add(new HarvestCrate { TenantId = _t, CrateNo = 10, Kg = 6m, ContainerTypeId = _banyera.Id, ContainerName = _banyera.Name });
            h.TotalKg = h.Crates.Sum(c => c.Kg);
            h.Boxes = h.Crates.Count;
            h.Disposals.Add(new HarvestDisposal { TenantId = _t, Kg = 6m, Reason = DisposalReason.StaffOrHomeUse, Note = "Crate 10, shared with the farm staff" });
            _context.Harvests.Add(h);
            _context.SaveChanges();

            // The Base 10 scheme below its base ABW: ₱210 − (10 g − 8 g) × ₱5 = ₱200.
            var toProcessor = NewSale(_processor, day, "Net 5 days", day.AddDays(5), Base10Line(h, 114m));
            toProcessor.Payments.Add(Paid(day, Math.Round(toProcessor.Total / 2m, 2), "Bank transfer", "Half on delivery"));

            // The market buyer counts 95 pcs/kg: the "71+ pcs/kg" row of the market table.
            var row = _marketTable.Find(95m);
            var toMarket = NewSale(_market, day, "Cash on delivery", null, new SaleLine
            {
                TenantId = _t, HarvestId = h.Id, Kg = 60m, PricePerKg = row.PricePerKg, PriceMethod = PriceMethod.Table, PriceTableId = _marketTable.Id,
                PriceTableName = _marketTable.Name, PriceTableRowLabel = row.Label, PriceCountPerKg = 95m, ReferencePricePerKg = row.PricePerKg,
            });
            toMarket.Payments.Add(Paid(day, toMarket.Total, "Cash"));
            _context.Sales.AddRange(toProcessor, toMarket);
            _context.SaveChanges();
            foreach (var c in h.Crates)
            {
                c.SaleId = c.CrateNo <= 6 ? toProcessor.Id : c.CrateNo <= 9 ? toMarket.Id : null;
            }

            _context.SaveChanges();
        }

        // ---- CP-01, DOC 55: tubs weighed with the tub, partly sold on credit, a duplicate voided ----
        if (stocking.AddDays(55) <= yesterday)
        {
            var day = stocking.AddDays(55);
            var h = NewHarvest(1, 55, 5, 9.4m, 300);
            h.BuyerId = _manila.Id;
            h.WeighedBy = WeighedBy.Buyer;
            h.UseHarvestAbwForBiomass = true;
            h.Crates = Enumerable.Range(1, 5)
                .Select(n => new HarvestCrate { TenantId = _t, CrateNo = n, Kg = 25m, GrossKg = 26.2m, TareKg = _tub.TareKg, ContainerTypeId = _tub.Id, ContainerName = _tub.Name })
                .ToList();
            h.TotalKg = 125m;
            h.Boxes = 5;
            _context.Harvests.Add(h);
            _context.SaveChanges();

            SaleLine Line() => new() { TenantId = _t, HarvestId = h.Id, Kg = 100m, PricePerKg = 295m };
            var duplicate = NewSale(_manila, day, "Net 30 days", day.AddDays(30), Line());
            duplicate.VoidReason = "Entered twice; the sale is on the next receipt";
            var credit = NewSale(_manila, day, "Net 30 days", day.AddDays(30), Line());
            _context.Sales.AddRange(duplicate, credit);
            _context.SaveChanges();
            foreach (var c in h.Crates.Where(c => c.CrateNo <= 4))
            {
                c.SaleId = credit.Id;
            }

            duplicate.IsDeleted = true;
            duplicate.DeletionTime = Local(day, 14);
            duplicate.DeleterUserId = _ownerId;
            _context.SaveChanges();
        }

        // ---- HP-01, DOC 57: total only, unsold; a treatment still withdrawing at harvest ----
        if (stocking.AddDays(57) <= yesterday)
        {
            var day = stocking.AddDays(57);
            var batch = batches[2];
            var disinfectant = new InventoryItem
            {
                TenantId = _t, CreatorUserId = _ownerId, Category = InventoryCategory.PondStock, FeedType = "Disinfectant", Brand = "AquaTest", ProductName = "Iodine water disinfectant (test)", Code = "IOD",
                ActiveIngredient = "Povidone-iodine", DefaultWithdrawalDays = 7, Unit = "L", ReorderLevel = 2, PackSize = 1m, PackLabel = "container",
            };
            _context.InventoryItems.Add(disinfectant);
            _context.SaveChanges();
            var lot = Receive(disinfectant, "IOD-261101", 10m, 650m, new DateOnly(2026, 11, 1) <= yesterday ? new DateOnly(2026, 11, 1) : yesterday);
            var log = Log(batch, Local(stocking.AddDays(54), 10), LogType.ChemicalApplication);
            _context.ChemicalApplicationDetails.Add(new ChemicalApplicationDetail
            {
                Id = log.Id, TenantId = _t, Reason = "High Vibrio count after heavy rain", Dosage = 1m, DosageUnit = "L/1000 m²", Method = "Diluted, broadcast over the pond",
                WithdrawalDays = 7,
            });
            Move(lot, log.ObservedAtUtc, StockMovementType.Usage, -1m, batch.Id, sourceLogId: log.Id);

            // Treated again after the high-mortality morning. This withdrawal period is still running, so HP-01's upcoming
            // harvest moves to its end (DEC-147).
            if (lastDoc >= 74)
            {
                var again = Log(batch, Local(stocking.AddDays(lastDoc - 1), 10), LogType.ChemicalApplication);
                _context.ChemicalApplicationDetails.Add(new ChemicalApplicationDetail
                {
                    Id = again.Id, TenantId = _t, Reason = "Disease concern after high mortality", Dosage = 1m, DosageUnit = "L/1000 m²", Method = "Diluted, broadcast over the pond",
                    WithdrawalDays = 10,
                });
                Move(lot, again.ObservedAtUtc, StockMovementType.Usage, -1m, batch.Id, sourceLogId: again.Id);
            }

            var h = NewHarvest(2, 57, 15, 10.1m, 300);
            h.WeighedBy = WeighedBy.Farm;
            h.TotalKg = 85m;
            h.Boxes = 5;
            h.NoNecrosis = false;
            h.QualityNotes = "A few soft shells and tail necrosis in the sample; harvested early ahead of the rain.";
            _context.Harvests.Add(h);
            _context.SaveChanges();
        }

        // ---- CP-02, DOC 63: Emergency harvest that emptied the pond (DEC-140) ----
        if (batches.Count > Plans.Length)
        {
            var day = stocking.AddDays(EmergencyDoc);
            var h = NewTotalOnlyHarvest(Plans.Length, EmergencyDoc, 5, 12.1m, 690m, 35);
            h.HarvestType = HarvestType.Emergency;
            h.ShrimpLeft = false;
            h.EmergencyReason = EmergencyReason.PoorWaterConditions;
            h.EmergencyNote = "Water quality could not be recovered after an aerator failure; the pond was emptied.";
            h.BuyerId = _processor.Id;
            h.Disposals.Add(new HarvestDisposal { TenantId = _t, Kg = 40m, Reason = DisposalReason.SpoiledOrLost, Note = "Soft and damaged shrimp set aside at weighing" });
            _context.Harvests.Add(h);
            batches[Plans.Length].ApplyHarvestOutcome(h.EmptiesPond, wasFinal: false);
            _context.SaveChanges();

            var sale = NewSale(_processor, day, "Net 7 days", day.AddDays(7), Base10Line(h, 600m));
            sale.Payments.Add(Paid(day, 50000m, "Bank transfer", "Part payment on delivery"));
            _context.Sales.Add(sale);
            _context.SaveChanges();
        }

        // ---- CP-01, DOC 72: sold over two days, some given away, the rest to be followed up on a chosen day ----
        if (stocking.AddDays(74) <= yesterday)
        {
            var day = stocking.AddDays(72);
            var h = NewTotalOnlyHarvest(1, 72, 5, 15.4m, 120m, 6);
            h.UseHarvestAbwForBiomass = true;
            h.BuyerId = _processor.Id;
            h.FollowUpOn = today.AddDays(3);
            h.Disposals.Add(new HarvestDisposal { TenantId = _t, Kg = 8m, Reason = DisposalReason.GivenAway, Note = "Given to neighbouring households" });
            _context.Harvests.Add(h);
            _context.SaveChanges();

            var first = NewSale(_processor, day, "Cash on delivery", null, Base10Line(h, 60m));
            first.Payments.Add(Paid(day, first.Total, "Cash"));
            var later = NewSale(_market, day.AddDays(2), "Cash on delivery", null,
                new SaleLine { TenantId = _t, HarvestId = h.Id, Kg = 30m, PricePerKg = 240m });
            later.Payments.Add(Paid(day.AddDays(2), later.Total, "Cash"));
            _context.Sales.AddRange(first, later);
            _context.SaveChanges();
        }

        // ---- HP-01: Emergency harvest on the high-mortality morning, shrimp left, so the batch stays Stocked ----
        if (lastDoc >= 74)
        {
            var doc = lastDoc - 2;
            var day = stocking.AddDays(doc);
            var h = NewTotalOnlyHarvest(2, doc, 9, Math.Round(GrowthCurve(Plans[2], doc), 1), 150m, 8);
            h.HarvestType = HarvestType.Emergency;
            h.ShrimpLeft = true;
            h.EmergencyReason = EmergencyReason.DiseaseConcern;
            h.EmergencyNote = "High mortality at dawn; part of the pond harvested the same morning.";
            h.BuyerId = _market.Id;
            _context.Harvests.Add(h);
            _context.SaveChanges();

            var sale = NewSale(_market, day, "Cash on delivery", null,
                new SaleLine { TenantId = _t, HarvestId = h.Id, Kg = 100m, PricePerKg = 200m });
            sale.Payments.Add(Paid(day, sale.Total, "Cash"));
            _context.Sales.Add(sale);
            _context.SaveChanges();
        }
    }
}
