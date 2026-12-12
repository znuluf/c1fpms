using Capstone.Common;
using Capstone.Ponds;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace Capstone.Production.Dto;

public class IndicatorsDto
{
    public decimal? StockingDensityPerM2 { get; set; }
    public int? Doc { get; set; }
    public decimal CumulativeFeedKg { get; set; }
    public decimal? CurrentAbwG { get; set; }
    public decimal? LatestSampleAbwG { get; set; }
    public long CumulativeMortality { get; set; }
    public decimal? CumulativeMortalityPct { get; set; }
    public decimal HarvestedPieces { get; set; }
    public decimal TotalHarvestKg { get; set; }
    public decimal? EstimatedPopulation { get; set; }
    public decimal? EstimatedBiomassKg { get; set; }
    public decimal? BiomassAbwG { get; set; }
    public string BiomassAbwSource { get; set; }
    public DateOnly? BiomassAbwSourceDate { get; set; }
    public Guid? BiomassAbwSourceId { get; set; }
    public decimal? FcrToDate { get; set; }
    public decimal? FinalFcr { get; set; }
    public decimal? SurvivalRatePct { get; set; }
    public decimal? EstimatedSurvivalPct { get; set; }

    /// <summary>"Estimate" or "Mortality": what remaining population and biomass are based on (DEC-53).</summary>
    public string PopulationBasis { get; set; }

    public int? CultureDays { get; set; }
    public decimal? FinalAbwG { get; set; }

    // ---- Where the figures came from (DEC-101), for "how this is worked out" on the batch page.
    /// <summary>"Sample" or "Harvest": the record the current ABW is from.</summary>
    public string AbwSource { get; set; }
    public DateOnly? AbwSourceDate { get; set; }
    /// <summary>The growth-sampling log id or the harvest id the ABW is from.</summary>
    public Guid? AbwSourceId { get; set; }
    public int? AbwSampleCount { get; set; }
    public decimal? AbwSampleWeightG { get; set; }
    public long PlCountStocked { get; set; }
    public decimal? SurvivalEstimatePct { get; set; }
    public DateOnly? SurvivalEstimateDate { get; set; }
    public Guid? SurvivalEstimateLogId { get; set; }
    public long MortalitySubtracted { get; set; }
    public decimal HarvestedPiecesSubtracted { get; set; }

    /// <summary>The farm day the figures are worked out for: today, or the day asked for (DEC-101).</summary>
    public DateOnly? AsOf { get; set; }

    public static IndicatorsDto From(BatchIndicators i) => new()
    {
        AbwSource = i.AbwSource,
        AbwSourceDate = i.AbwSourceDate,
        AbwSourceId = i.AbwSourceId,
        AbwSampleCount = i.AbwSampleCount,
        AbwSampleWeightG = i.AbwSampleWeightG,
        PlCountStocked = i.PlCountStocked,
        SurvivalEstimatePct = i.SurvivalEstimatePct,
        SurvivalEstimateDate = i.SurvivalEstimateDate,
        SurvivalEstimateLogId = i.SurvivalEstimateLogId,
        MortalitySubtracted = i.MortalitySubtracted,
        HarvestedPiecesSubtracted = i.HarvestedPiecesSubtracted,
        StockingDensityPerM2 = i.StockingDensityPerM2,
        Doc = i.Doc,
        CumulativeFeedKg = i.CumulativeFeedKg,
        CurrentAbwG = i.CurrentAbwG,
        LatestSampleAbwG = i.LatestAbwG,
        CumulativeMortality = i.CumulativeMortality,
        CumulativeMortalityPct = i.CumulativeMortalityPct,
        HarvestedPieces = i.HarvestedPieces,
        TotalHarvestKg = i.TotalHarvestKg,
        EstimatedPopulation = i.EstimatedPopulation,
        EstimatedBiomassKg = i.EstimatedBiomassKg,
        BiomassAbwG = i.BiomassAbwG,
        BiomassAbwSource = i.BiomassAbwSource,
        BiomassAbwSourceDate = i.BiomassAbwSourceDate,
        BiomassAbwSourceId = i.BiomassAbwSourceId,
        FcrToDate = i.FcrToDate,
        FinalFcr = i.FinalFcr,
        SurvivalRatePct = i.SurvivalRatePct,
        EstimatedSurvivalPct = i.EstimatedSurvivalPct,
        PopulationBasis = i.PopulationBasis,
        CultureDays = i.CultureDays,
        FinalAbwG = i.FinalAbwG,
    };
}

public class CycleListDto
{
    public Guid Id { get; set; }
    public string CycleCode { get; set; }
    public CycleStatus Status { get; set; }
    public Guid FryDeliveryId { get; set; }
    public string HatcheryName { get; set; }
    public string HatcheryShortCode { get; set; }
    public string FryReceiptNo { get; set; }
    /// <summary>DEC-265: the fry delivery's farm reference, "SNA-260913".</summary>
    public string FryFarmReference { get; set; }

    /// <summary>Earliest stocking date of its batches (computed).</summary>
    public DateOnly? StartDate { get; set; }

    public int BatchCount { get; set; }
    public int OpenBatchCount { get; set; }
    public long PlReceived { get; set; }
    public long PlStocked { get; set; }
    public long PlLeft { get; set; }

    /// <summary>Confirmed at closing (DEC-64).</summary>
    public CycleOutcome? Outcome { get; set; }
}

/// <summary>A reopening shown in a batch's or cycle's history (DEC-64).</summary>
public class ReopenEventDto
{
    public DateTime ReopenedAtUtc { get; set; }
    public string ReopenedBy { get; set; }
    public string Reason { get; set; }
}

public class ReopenInput
{
    public Guid Id { get; set; }

    [Required, StringLength(ReopenEvent.MaxReasonLength, MinimumLength = 3)]
    public string Reason { get; set; }

    public string RowVersion { get; set; }
}

public class CycleDetailDto : CycleListDto
{
    /// <summary>Pre-selected outcome at closing: Failed when every batch failed, else Completed (DEC-64).</summary>
    public CycleOutcome SuggestedOutcome { get; set; }

    public bool CanReopen { get; set; }
    public List<ReopenEventDto> Reopenings { get; set; } = new();
    public long PlNotStocked { get; set; }
    public bool IsStockingFinished { get; set; }
    public DateOnly DeliveryDate { get; set; }
    public int? PlAgeDays { get; set; }
    public DateTime? ClosedAtUtc { get; set; }
    public string ClosedBy { get; set; }
    public string RowVersion { get; set; }
    public List<BatchListDto> Batches { get; set; } = new();
    public decimal TotalHarvestKg { get; set; }
    public decimal TotalFeedKg { get; set; }

    /// <summary>Active, PL left in the delivery, and the user may stock.</summary>
    public bool CanCreateBatch { get; set; }

    /// <summary>Owner, Active, every batch Closed.</summary>
    public bool CanClose { get; set; }
}

public class CloseCycleInput
{
    public Guid Id { get; set; }

    /// <summary>Completed or Failed, confirmed by the Owner (DEC-64).</summary>
    public CycleOutcome? Outcome { get; set; }

    /// <summary>DEC-262: when the cycle was closed (ISO with offset); empty means now. Not before its last batch closed.</summary>
    public DateTime? ClosedAt { get; set; }

    public string RowVersion { get; set; }
}

public class CloseBatchInput
{
    public Guid Id { get; set; }

    /// <summary>The Owner confirms that records become read-only.</summary>
    public bool ConfirmReadOnly { get; set; }

    /// <summary>DEC-262: when the batch was closed (ISO with offset); empty means now. Not before its last harvest.</summary>
    public DateTime? ClosedAt { get; set; }

    public string RowVersion { get; set; }
}

public class StatusChangeInput
{
    public Guid Id { get; set; }
    public string RowVersion { get; set; }
}

public class GetBatchPageInput : Capstone.Common.PagedInput
{
    public Guid? CycleId { get; set; }
    public Guid? PondId { get; set; }
    public BatchStatus? Status { get; set; }
    public bool OpenOnly { get; set; }
}

/// <summary>How many batches fall in each status for the current search and "open only" choice (the counts on the status chips).</summary>
public class GetBatchStatusCountsInput
{
    [System.ComponentModel.DataAnnotations.StringLength(60)]
    public string Search { get; set; }

    public bool OpenOnly { get; set; }
}

public class StatusCountDto
{
    public int Status { get; set; }
    public int Count { get; set; }
}

public class BatchListDto
{
    public Guid Id { get; set; }
    public string BatchCode { get; set; }
    public string Letter { get; set; }
    public Guid CycleId { get; set; }
    public string CycleCode { get; set; }
    public Guid PondId { get; set; }
    public string PondCode { get; set; }
    public BatchStatus Status { get; set; }
    public DateOnly? StockingDate { get; set; }
    public long? PlCountStocked { get; set; }
    public int? Doc { get; set; }
    /// <summary>A closed batch's final days of culture, shown where <see cref="Doc"/> is empty (MSU demo run).</summary>
    public int? CultureDays { get; set; }
    public decimal? CurrentAbwG { get; set; }
    public decimal? FcrToDate { get; set; }
    public decimal? EstimatedSurvivalPct { get; set; }

    /// <summary>Who looks after the batch, as equals, and who covers until when (DEC-127).</summary>
    public List<long> TechnicianUserIds { get; set; } = new();
    public List<string> TechnicianNames { get; set; } = new();
    /// <summary>The names as one phrase: "Tomas Reyes and Jun Cruz".</summary>
    public string TechnicianName { get; set; }
    public long? CoverUserId { get; set; }
    public string CoverName { get; set; }
    public DateOnly? CoverUntil { get; set; }

    /// <summary>The signed-in user looks after this batch today, as its technician or covering (DEC-127).</summary>
    public bool IsMine { get; set; }
    /// <summary>The cover while covering, else the technicians: the name to show as who looks after the batch today.</summary>
    public string LookingAfterName { get; set; }
    /// <summary>A cover is named and today is on or before their last day.</summary>
    public bool CoverActive { get; set; }
}

/// <summary>A batch's culture plan (DEC-198): the plan today, every version with the day it applies from, and the choices.</summary>
public class BatchCulturePlanDto
{
    public Guid BatchId { get; set; }
    /// <summary>The plan in effect today.</summary>
    public CulturePlanDto Current { get; set; }
    /// <summary>A change set for a later day, if any.</summary>
    public CulturePlanVersionDto Upcoming { get; set; }
    /// <summary>Oldest first. Empty for a batch stocked before plans were kept: it follows Farm settings until changed.</summary>
    public List<CulturePlanVersionDto> Versions { get; set; } = new();
    public bool FollowsFarmSettings { get; set; }
    public bool CanChange { get; set; }
    /// <summary>The earliest day a change can apply from: today, or the stocking day if later.</summary>
    public DateOnly EarliestChange { get; set; }
    public List<Farms.WaterParameterOptionDto> WaterParameters { get; set; } = new();
}

public class ChangeCulturePlanInput
{
    public Guid BatchId { get; set; }
    /// <summary>The first day the new plan applies; today or later.</summary>
    public DateOnly EffectiveFrom { get; set; }
    [Required] public CulturePlanDto Plan { get; set; }
    [StringLength(BatchCulturePlan.MaxReasonLength)] public string Reason { get; set; }
}

public class SetBatchTechnicianInput
{
    public Guid Id { get; set; }

    /// <summary>Everyone who looks after the batch, as equals; empty leaves it without anyone named.</summary>
    public List<long> TechnicianUserIds { get; set; } = new();

    public long? CoverUserId { get; set; }
    public DateOnly? CoverUntil { get; set; }
}

public class TechnicianOptionDto
{
    public long Id { get; set; }
    public string Name { get; set; }
    public string RoleName { get; set; }
    /// <summary>Holds the Farm technician role; preselected when they are the only one.</summary>
    public bool IsTechnician { get; set; }
}

public class BatchDetailDto : BatchListDto
{
    public decimal PondAreaM2AtStocking { get; set; }
    public DateTime? StockedAtUtc { get; set; }
    public int? AcclimationMinutes { get; set; }
    public decimal? InitialSurvivalEstimatePct { get; set; }
    public Guid FryDeliveryId { get; set; }
    public string HatcheryName { get; set; }
    public string FryReceiptNo { get; set; }
    /// <summary>DEC-265: the fry delivery's farm reference, "SNA-260913".</summary>
    public string FryFarmReference { get; set; }

    /// <summary>DEC-271: for the delivery's one line, "SNA-260913 · Sep 13, 2026 5:30 AM · receipt SNA-DR-0912".</summary>
    public string HatcheryShortCode { get; set; }

    public DateTime? FryReceivedAtUtc { get; set; }
    public DateOnly? FryDeliveryDate { get; set; }
    public int? PlAgeDays { get; set; }
    public string HatcheryCertificationStatusAtStocking { get; set; }

    /// <summary>The BFAR accreditation that applied on the stocking day (DEC-209); null when the hatchery had none on record.</summary>
    public StockingAccreditationDto HatcheryAccreditation { get; set; }
    public decimal? StockingDensityPerM2 { get; set; }
    public string SfscNo { get; set; }

    /// <summary>Latest (EndDate or log date) + WithdrawalDays across the batch's treatments (DEC-57).</summary>
    public DateOnly? EarliestSafeHarvestDate { get; set; }
    public bool HarvestReadinessReached { get; set; }
    public bool HarvestReadinessSampleIsRecent { get; set; }
    public decimal? TargetHarvestAbwG { get; set; }
    public int? MaxCultureDays { get; set; }
    public DateOnly? HarvestReadinessSampleDate { get; set; }

    /// <summary>Owner, Closed batch, cycle not Closed, and no other open batch in the pond (DEC-64).</summary>
    public bool CanReopen { get; set; }

    /// <summary>Why the Owner cannot reopen a Closed batch right now (for example the cycle is Closed).</summary>
    public string ReopenBlockedReason { get; set; }

    public List<ReopenEventDto> Reopenings { get; set; } = new();

    /// <summary>Snapshots at stocking (DEC-52).</summary>
    public FarmingSystem? FarmingSystemAtStocking { get; set; }
    public PondConstructionType? ConstructionTypeAtStocking { get; set; }
    public DensityFlag? DensityFlag { get; set; }
    public decimal? FinalAbwG { get; set; }
    public decimal? FinalFcr { get; set; }
    public decimal? SurvivalRatePct { get; set; }
    public decimal? TotalHarvestKg { get; set; }
    public decimal? TotalFeedKg { get; set; }
    /// <summary>The pond water read at stocking (the pre-stocking log), in the reference data's order (MSU demo run).</summary>
    public List<Capstone.Logbooks.Dto.MeasurementDto> StockingReadings { get; set; } = new();
    public DateTime? ClosedAtUtc { get; set; }
    public string ClosedBy { get; set; }
    public string RowVersion { get; set; }
    public IndicatorsDto Indicators { get; set; }
    public Dictionary<string, int> LogCounts { get; set; } = new();
    public List<string> AllowedLogTypes { get; set; } = new();
    public bool CanClose { get; set; }
    public bool CanAddHarvest { get; set; }
    public bool IsReadOnly { get; set; }
}

public class GetBatchesInput
{
    public string Search { get; set; }
    public Guid? CycleId { get; set; }
    public Guid? PondId { get; set; }
    public BatchStatus? Status { get; set; }
    public bool OpenOnly { get; set; }
}

public class ReadingInput
{
    [Required]
    public string ParameterCode { get; set; }

    public decimal Value { get; set; }
}

// ---------------------------------------------------------------- Create Batch (Stocking) stepper (Refs 5.1–5.3, AC-08 to AC-10)

public class GetStockingOptionsInput
{
    /// <summary>Set when adding batches to an Active cycle; empty when starting a new cycle.</summary>
    public Guid? CycleId { get; set; }
}

public class StockingOptionsDto
{
    /// <summary>New cycle: Received deliveries no cycle uses yet. Adding to a cycle: only that cycle's delivery.</summary>
    public List<StockingDeliveryDto> Deliveries { get; set; } = new();

    /// <summary>Prepared ponds with no open batch.</summary>
    public List<StockingPondDto> Ponds { get; set; } = new();

    /// <summary>Prepared ponds that cannot be stocked yet, with the reason (for example a batch not yet closed).</summary>
    public List<StockingPondDto> BlockedPonds { get; set; } = new();

    public Guid? CycleId { get; set; }
    public string CycleCode { get; set; }
    public decimal? DefaultHarvestTargetAbwG { get; set; }
    public int DefaultMaxCultureDays { get; set; } = 90;

    /// <summary>The culture plan a new batch starts from: Farm settings (DEC-198).</summary>
    public CulturePlanDto DefaultPlan { get; set; }

    /// <summary>The water parameters a plan's schedule can name.</summary>
    public List<Farms.WaterParameterOptionDto> WaterParameters { get; set; } = new();
}

public class StockingDeliveryDto
{
    public Guid Id { get; set; }
    public string HatcheryName { get; set; }
    public string HatcheryShortCode { get; set; }
    public string FryReceiptNo { get; set; }
    /// <summary>DEC-265: the fry delivery's farm reference, "SNA-260913".</summary>
    public string FryFarmReference { get; set; }
    public DateTime? ReceivedAtUtc { get; set; }
    public DateOnly DeliveryDate { get; set; }
    public int? PlAgeDays { get; set; }
    public long PlReceived { get; set; }
    public long PlLeft { get; set; }

    /// <summary>Days since the delivery was received (farm-local).</summary>
    public int DaysSinceReceived { get; set; }

    /// <summary>DEC-261: the delivery's planned ponds not stocked yet, with their preparation state.</summary>
    public List<StockingPlannedPondDto> PlannedPonds { get; set; } = new();
}

/// <summary>DEC-261: a planned pond of a delivery, for the stocking page.</summary>
public class StockingPlannedPondDto
{
    public Guid PondId { get; set; }
    public string PondCode { get; set; }
    public long PlannedPlCount { get; set; }
    public string PreparationState { get; set; }
}

public class StockingPondDto
{
    public Guid Id { get; set; }
    public string PondCode { get; set; }
    public string Name { get; set; }
    public decimal AreaM2 { get; set; }
    public decimal MaxDepthM { get; set; }
    public Ponds.FarmingSystem FarmingSystem { get; set; }
    public Ponds.PondConstructionType ConstructionType { get; set; }

    /// <summary>The farm's effective density band for this pond (DEC-65), for the live check in the stepper.</summary>
    public decimal? BandMinPlM2 { get; set; }
    public decimal? BandMaxPlM2 { get; set; }
    public string BandSource { get; set; }
    public DateTime? PreparedAtUtc { get; set; }

    /// <summary>DEC-261: the delivery this pond is planned for, if any; it cannot be stocked from another one.</summary>
    public Guid? ReservedForDeliveryId { get; set; }
    public string BlockedReason { get; set; }
}

public class BatchStockingInput
{
    public Guid PondId { get; set; }

    [Range(1, 10000000, ErrorMessage = "The stocking count must be greater than zero.")]
    public long PlCount { get; set; }

    /// <summary>Stocking date and time (ISO with offset). Not before the delivery date; not in the future.</summary>
    public DateTime StockedAt { get; set; }

    [Range(0, 600)]
    public int? AcclimationMinutes { get; set; }

    [Range(0, 100)]
    public decimal? InitialSurvivalEstimatePct { get; set; }

    [Range(typeof(decimal), "0.1", "60")] public decimal? TargetHarvestAbwG { get; set; }
    [Range(1, 180)] public int? MaxCultureDays { get; set; }

    /// <summary>The batch's culture plan (DEC-198): feeding times, tray check and water tests. Empty: Farm settings.</summary>
    public CulturePlanDto Plan { get; set; }

    /// <summary>Who will look after the batch (DEC-127); optional. A technician who stocks is named whatever this says.</summary>
    public List<long> TechnicianUserIds { get; set; } = new();

    /// <summary>Pre-stocking water quality: DO, temperature, pH and salinity required; others optional.</summary>
    public List<ReadingInput> Readings { get; set; } = new();
}

public class CreateBatchesInput
{
    /// <summary>New cycle: the Received delivery to stock from.</summary>
    public Guid? FryDeliveryId { get; set; }

    /// <summary>Adding batches: the Active cycle.</summary>
    public Guid? CycleId { get; set; }

    [Required]
    public List<BatchStockingInput> Batches { get; set; } = new();

    /// <summary>Makes a retried submit safe: the same id returns the batches already created.</summary>
    public Guid? ClientRequestId { get; set; }
}

public class CreatedBatchDto
{
    public Guid Id { get; set; }
    public string BatchCode { get; set; }
    public string PondCode { get; set; }
    public decimal? StockingDensityPerM2 { get; set; }
    public DensityFlag? DensityFlag { get; set; }
}

public class CreateBatchesResultDto
{
    public Guid CycleId { get; set; }
    public string CycleCode { get; set; }
    public bool CycleCreated { get; set; }
    public bool WasDuplicate { get; set; }
    public List<CreatedBatchDto> Batches { get; set; } = new();
    public long PlLeft { get; set; }
    public List<WarningDto> Warnings { get; set; } = new();
}

/// <summary>What Close Batch shows before the confirmation (DEC-50): blank daily records from stocking to the end of culture.</summary>
public class CloseCheckDto
{
    public Guid BatchId { get; set; }
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
    public int BlankFeedingSlots { get; set; }
    public int NotFedSlots { get; set; }
    public int BlankWaterDays { get; set; }

    /// <summary>Days with at least one blank, oldest first (at most 60).</summary>
    public List<BlankDayDto> BlankDays { get; set; } = new();
    public int BlankDaysTotal { get; set; }

    /// <summary>DEC-67: harvested kg, sold, recorded as not sold, and neither.</summary>
    public decimal HarvestedKg { get; set; }
    public decimal SoldKg { get; set; }
    public decimal NotSoldKg { get; set; }
    public decimal UnaccountedKg { get; set; }

    /// <summary>DEC-73: lots this batch used that are still flagged for stock reconciliation.</summary>
    public List<FlaggedLotDto> FlaggedLots { get; set; } = new();

    /// <summary>DEC-79: the batch's fry delivery has no Shrimp Fry Source Certificate number (listed, never blocks).</summary>
    public bool SfscMissing { get; set; }

    public string FryReceiptNo { get; set; }
}

public class FlaggedLotDto
{
    public string LotNumber { get; set; }
    public string Product { get; set; }
}

public class BlankDayDto
{
    public DateOnly Date { get; set; }
    public string Missing { get; set; }
}

/// <summary>One day of the batch log calendar: the daily records (DEC-50) plus markers for the event records logged that day.</summary>
public class BatchLogCalendarDayDto
{
    public DateOnly Date { get; set; }
    /// <summary>One cell per feeding of the day, feeding 1 first (DEC-61).</summary>
    public List<DailyCellStatus> Feedings { get; set; } = new();
    public DailyCellStatus Water { get; set; }
    /// <summary>The scheduled water tests still due that day (DEC-195).</summary>
    public List<string> WaterMissing { get; set; } = new();
    /// <summary>Feedings fed without the tray check the farm expects (DEC-197).</summary>
    public List<int> TrayMissing { get; set; } = new();
    public bool HasMortality { get; set; }
    public bool HasGrowthSampling { get; set; }
    public bool HasChemical { get; set; }
}

/// <summary>Every day of a batch from stocking to the end of culture, for the calendar grid on Batch detail. Status only: nothing is overdue.</summary>
public class BatchLogCalendarDto
{
    public Guid BatchId { get; set; }
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
    public List<BatchLogCalendarDayDto> Days { get; set; } = new();
}

/// <summary>A hatchery's BFAR accreditation as it stood on a batch's stocking day (DEC-209).</summary>
public class StockingAccreditationDto
{
    public Guid CertificateId { get; set; }
    public string CertificateNo { get; set; }
    public DateOnly? ExpiryDate { get; set; }

    /// <summary>True when the accreditation had expired by the stocking day.</summary>
    public bool ExpiredAtStocking { get; set; }

    public static StockingAccreditationDto From(Capstone.Resources.HatcheryCertificate c, DateOnly? stockingDate) => c == null ? null : new()
    {
        CertificateId = c.Id, CertificateNo = c.CertificateNo, ExpiryDate = c.ExpiryDate,
        ExpiredAtStocking = stockingDate.HasValue && c.IsExpiredOn(stockingDate.Value),
    };
}
