using Capstone.Common;
using Capstone.Production;
using Capstone.Production.Dto;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace Capstone.Logbooks.Dto;

public class FeedingLineInput
{
    public Guid LotId { get; set; }

    [Range(0.001, 1000, ErrorMessage = "Feed per lot must be more than 0 and at most 1,000 kg.")]
    public decimal Kg { get; set; }
}

/// <summary>One numbered feeding of one batch on one farm-local day (Ref 6.1, DEC-61). Saving again updates it.</summary>
public class SaveFeedingSessionInput
{
    public Guid BatchId { get; set; }
    public DateOnly FeedDate { get; set; }

    /// <summary>The feeding's number in the day, 1 to 8 (DEC-61). Feeding 1 and 2 were AM and PM before DEC-61.</summary>
    public int Session { get; set; }

    /// <summary>Fed (with lots) or Not fed (no lots, no stock movement) (DEC-50).</summary>
    public FeedingStatus Status { get; set; } = FeedingStatus.Fed;

    /// <summary>Optional feeding-tray check observed after feeding (NotChecked, Cleared, Consumed, Leftover).</summary>
    public FeedingTrayStatus TrayStatus { get; set; } = FeedingTrayStatus.NotChecked;

    /// <summary>
    /// Each tray's leftover feed in percent, in tray order (DEC-184): 0 is cleared, 1 to 100 is feed left, null is not
    /// checked. When given, TrayStatus becomes their summary.
    /// </summary>
    public List<int?> TrayLeftovers { get; set; }

    /// <summary>One or more feed lots and the kilograms taken from each (Fed sessions only).</summary>
    public List<FeedingLineInput> Lines { get; set; } = new();

    [StringLength(FeedingSession.MaxNotesLength)]
    public string Notes { get; set; }

    /// <summary>Optional time of feeding as 24-hour "HH:mm" in farm time (DEC-71). Ignored for Not fed sessions.</summary>
    [StringLength(10)]
    public string FedAtTime { get; set; }

    /// <summary>Client-generated id that makes retries duplicate-safe.</summary>
    public Guid ClientRequestId { get; set; }

    /// <summary>
    /// The sheet showed this feeding as not yet recorded (DEC-127). When someone else has recorded it meanwhile, the save is
    /// refused with their name instead of correcting their entry unseen. False keeps the older correct-or-create behaviour.
    /// </summary>
    public bool ExpectNew { get; set; }
}

public class FeedingLineDto
{
    public Guid LotId { get; set; }
    public string Label { get; set; }
    public decimal Kg { get; set; }
}

public class FeedingSessionDto
{
    public Guid Id { get; set; }
    public Guid BatchId { get; set; }
    public string BatchCode { get; set; }
    public string PondCode { get; set; }
    public DateOnly FeedDate { get; set; }
    public int Session { get; set; }
    public FeedingStatus Status { get; set; }
    public FeedingTrayStatus TrayStatus { get; set; }
    /// <summary>Each tray's leftover percent (DEC-184); null for a tray not checked; empty when no tray was recorded.</summary>
    public List<int?> TrayLeftovers { get; set; } = new();
    public decimal Kg { get; set; }
    public List<FeedingLineDto> Lines { get; set; } = new();
    public string Notes { get; set; }
    public string FedAtTime { get; set; }
    public string RecordedBy { get; set; }
    public DateTime CreationTime { get; set; }
    public bool CanEdit { get; set; }
    public bool CanVoid { get; set; }
}

public class SaveFeedingResultDto
{
    public FeedingSessionDto Session { get; set; }
    public bool WasDuplicate { get; set; }

    /// <summary>True when the batch already had this day's session and it was updated.</summary>
    public bool WasUpdate { get; set; }

    public List<WarningDto> Warnings { get; set; } = new();
    public IndicatorsDto Indicators { get; set; }
}

public class GetFeedingSessionsInput : Capstone.Common.PagedInput
{
    public Guid? BatchId { get; set; }
    public Guid? CycleId { get; set; }
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
}

public class GetFeedingSheetInput
{
    /// <summary>Optional: limit the sheet to one cycle. Without it the sheet lists every open batch on the farm (DEC-54).</summary>
    public Guid? CycleId { get; set; }

    /// <summary>Optional: limit the sheet to one pond's batch (the Ponds filter on the page).</summary>
    public Guid? BatchId { get; set; }

    public DateOnly FeedDate { get; set; }
}

/// <summary>The daily feeding sheet: every open batch on the farm, grouped by pond, with its numbered feedings (Ref 6.1, DEC-54, DEC-61).</summary>
public class FeedingSheetDto
{
    public Guid? CycleId { get; set; }
    public string CycleCode { get; set; }
    public DateOnly FeedDate { get; set; }

    /// <summary>The longest feeding schedule among the sheet's batches (DEC-61, DEC-198); each row has its own.</summary>
    public List<string> FeedingTimes { get; set; } = new();

    /// <summary>The farm checks trays after every feeding (DEC-197); off when tray checks are optional.</summary>
    public bool TrayCheckEveryFeeding { get; set; }

    public List<FeedingSheetRowDto> Rows { get; set; } = new();
}

public class FeedingSheetRowDto
{
    public Guid BatchId { get; set; }
    public string BatchCode { get; set; }
    public string PondCode { get; set; }
    public Guid CycleId { get; set; }
    public string CycleCode { get; set; }
    public BatchStatus Status { get; set; }
    /// <summary>This batch's feeding times on the sheet's day, from its culture plan (DEC-198).</summary>
    public List<string> FeedingTimes { get; set; } = new();
    /// <summary>This batch checks trays after every feeding on the sheet's day (DEC-197, DEC-198).</summary>
    public bool TrayCheckEveryFeeding { get; set; }
    /// <summary>
    /// One slot per feeding, feeding 1 first (DEC-61): the batch's scheduled feedings plus any feeding logged beyond the
    /// schedule. A slot with no session yet is null.
    /// </summary>
    public List<FeedingSessionDto> Sessions { get; set; } = new();
}

public class SaveFeedingSheetInput
{
    public List<SaveFeedingSessionInput> Sessions { get; set; } = new();
}

public class GetDailyLogStatusInput
{
    /// <summary>Last farm-local day shown; defaults to today.</summary>
    public DateOnly? EndDate { get; set; }

    /// <summary>Number of days shown, 1–31 (default 7).</summary>
    public int Days { get; set; } = 7;
}

public class DailyLogCellDto
{
    public DateOnly Date { get; set; }
    /// <summary>One cell per feeding of the day, feeding 1 first (DEC-61).</summary>
    public List<DailyCellStatus> Feedings { get; set; } = new();
    public DailyCellStatus Water { get; set; }
    /// <summary>The scheduled parameters due that day and not measured (DEC-195).</summary>
    public List<string> WaterMissing { get; set; } = new();
    /// <summary>Feedings fed without the tray check the farm expects (DEC-197).</summary>
    public List<int> TrayMissing { get; set; } = new();

    /// <summary>A mortality, growth-sampling or chemical entry was observed on this farm day (shown as a dot, never required).</summary>
    public bool Mortality { get; set; }

    public bool GrowthSampling { get; set; }
    public bool Chemical { get; set; }

    /// <summary>A water-quality reading on this farm day was outside the farm's range (DEC-103).</summary>
    public bool WaterOutOfRange { get; set; }
}

/// <summary>One open batch in the Daily log status view (DEC-50): daily records per day, event records as time since the last log.</summary>
public class DailyLogStatusRowDto
{
    public Guid BatchId { get; set; }
    public string BatchCode { get; set; }
    public Guid PondId { get; set; }
    public string PondCode { get; set; }
    public string CycleCode { get; set; }
    public DateOnly? StockingDate { get; set; }
    public List<DailyLogCellDto> Days { get; set; } = new();
    public int? DaysSinceMortality { get; set; }
    public int? DaysSinceGrowthSampling { get; set; }
    public int? DaysSinceChemical { get; set; }

    /// <summary>The latest unresolved out-of-range water readings, e.g. "DO 3.1 mg/L (low)".</summary>
    public string WaterAlert { get; set; }
    public DateOnly? WaterAlertDate { get; set; }
    public Guid? WaterAlertLogId { get; set; }
    public string WaterAlertStatus { get; set; }
    public string WaterAlertActionNote { get; set; }

    /// <summary>Who looks after the batch today (the cover while covering), and whether that is the signed-in user (DEC-127).</summary>
    public string TechnicianName { get; set; }
    /// <summary>Each person who looks after the batch today, for a filter by person (DEC-127).</summary>
    public List<string> TechnicianNames { get; set; } = new();
    public bool IsMine { get; set; }
}

public class DailyLogStatusDto
{
    public DateOnly From { get; set; }
    public DateOnly To { get; set; }
    public List<DailyLogStatusRowDto> Rows { get; set; } = new();
}
