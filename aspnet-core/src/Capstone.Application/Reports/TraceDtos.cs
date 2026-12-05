using System;
using System.Collections.Generic;

namespace Capstone.Reports.Dto;

/// <summary>
/// Trace report for one batch (DEC-72), or for one harvest lot code (DEC-84): fry source, feed and chemical lots, harvest and
/// where it went. Read-only. For a lot code, feed and treatments stop at that harvest and only that harvest's sales are listed.
/// </summary>
public class BatchTraceDto
{
    /// <summary>The lot code this sheet is limited to (DEC-84); null for a whole-batch trace.</summary>
    public string LotCode { get; set; }

    public Guid? LotHarvestId { get; set; }

    /// <summary>The lot's harvest day (farm time): feed fed after it and treatments applied after its harvest time are left out.</summary>
    public DateOnly? LotHarvestDate { get; set; }

    /// <summary>Lot trace only: treatments whose earliest safe harvest date is after this lot's harvest date.</summary>
    public int WithdrawalNotMetCount { get; set; }

    public string FarmName { get; set; }
    public string BfarRegistrationNo { get; set; }

    /// <summary>Current records of the document types marked "Show on printouts" (DEC-215).</summary>
    public List<Capstone.Compliance.PrintedDocumentDto> PrintedDocuments { get; set; } = new();
    public DateTime GeneratedAtUtc { get; set; }

    public Guid BatchId { get; set; }
    public string BatchCode { get; set; }
    public string CycleCode { get; set; }
    public string PondCode { get; set; }
    public int BatchStatus { get; set; }

    public TraceFrySourceDto FrySource { get; set; }
    public TraceStockingDto Stocking { get; set; }
    public List<TraceFeedLotDto> FeedLots { get; set; } = new();
    public int FeedingSessionsFed { get; set; }
    public int FeedingSessionsNotFed { get; set; }
    public List<TraceTreatmentDto> Treatments { get; set; } = new();

    /// <summary>Pond stock applied while preparing the pond before stocking (DEC-201).</summary>
    public List<TracePreparationInputDto> PreparationInputs { get; set; } = new();

    /// <summary>Entries in the preparation round the batch was stocked from (work and applications).</summary>
    public int PreparationEntryCount { get; set; }
    public List<TraceHarvestDto> Harvests { get; set; } = new();
    public List<TraceSaleDto> Sales { get; set; } = new();
    public List<TraceDisposalDto> Disposals { get; set; } = new();

    /// <summary>Harvested kg minus sold kg minus disposed kg (never below 0); the figure Close Batch also lists.</summary>
    public decimal UnaccountedKg { get; set; }

    /// <summary>For a lot: water readings out of the farm's range in the 7 days up to its harvest (DEC-199).</summary>
    public int WaterOutOfRangeBeforeHarvest { get; set; }
    public decimal HarvestedKg { get; set; }
    public decimal SoldKg { get; set; }
    public decimal DisposedKg { get; set; }
}

/// <summary>One lot of pond stock applied in the pond's preparation (DEC-201).</summary>
public class TracePreparationInputDto
{
    public DateOnly Date { get; set; }

    /// <summary>Days from the application to the stocking day.</summary>
    public int? DaysBeforeStocking { get; set; }
    /// <summary>The item's type from the farm's presets (DEC-205); null when the item has none.</summary>
    public string ItemType { get; set; }
    public string Product { get; set; }
    public string ActiveIngredient { get; set; }
    public string LotNumber { get; set; }
    public string Supplier { get; set; }
    public string Quantity { get; set; }
    public bool NeedsReconciliation { get; set; }
    public string Note { get; set; }
}

public class TraceFrySourceDto
{
    /// <summary>The fry delivery, so the report can link to where a missing certificate number is recorded.</summary>
    public Guid DeliveryId { get; set; }

    public string HatcheryName { get; set; }
    public string HatcheryShortCode { get; set; }
    public string BfarAccreditationNo { get; set; }
    public int AccreditationStatus { get; set; }
    public string FryReceiptNo { get; set; }
    public DateOnly DeliveryDate { get; set; }
    public int? PlAgeDays { get; set; }
    public long PlReceived { get; set; }
    public string SfscNo { get; set; }

    /// <summary>
    /// DEC-209: the hatchery's BFAR accreditation that applied on the stocking day, linked on the batch; null when the
    /// hatchery had none on record then.
    /// </summary>
    public Capstone.Production.Dto.StockingAccreditationDto AccreditationAtStocking { get; set; }

    /// <summary>The batch's certification note made at stocking (accreditation and, on older records, the health certificate).</summary>
    public string CertificationAtStocking { get; set; }

    /// <summary>DEC-79: no Shrimp Fry Source Certificate number on the delivery.</summary>
    public bool SfscMissing => string.IsNullOrWhiteSpace(SfscNo);
}

public class TraceStockingDto
{
    public DateOnly? StockingDate { get; set; }
    public long? PlStocked { get; set; }
    public decimal PondAreaM2 { get; set; }
    public int? FarmingSystem { get; set; }
    public int? ConstructionType { get; set; }
    public int? DensityFlag { get; set; }
    public decimal? DensityPerM2 { get; set; }
}

public class TraceFeedLotDto
{
    public string Product { get; set; }
    public string FeedType { get; set; }
    public string LotNumber { get; set; }
    public string Supplier { get; set; }
    public DateOnly? FirstFedOn { get; set; }
    public DateOnly? LastFedOn { get; set; }
    public decimal Kg { get; set; }

    /// <summary>The lot is flagged for stock reconciliation, so its lot and kg figures may be unreliable (DEC-73).</summary>
    public bool NeedsReconciliation { get; set; }
}

public class TraceTreatmentDto
{
    public DateOnly Date { get; set; }
    public DateOnly? EndDate { get; set; }
    public string Product { get; set; }
    public string ActiveIngredient { get; set; }
    public string Category { get; set; }
    public string LotNumber { get; set; }
    public string Supplier { get; set; }
    public string Quantity { get; set; }
    public string Reason { get; set; }
    public decimal? Dosage { get; set; }
    public string DosageUnit { get; set; }
    public string Method { get; set; }
    public int? WithdrawalDays { get; set; }
    public DateOnly? EarliestSafeHarvestDate { get; set; }
    public string PrescriptionRef { get; set; }
    public bool NeedsReconciliation { get; set; }

    /// <summary>Lot trace only (DEC-84): the withdrawal period ended after the lot's harvest date.</summary>
    public bool WithdrawalNotMet { get; set; }
}

public class TraceHarvestDto
{
    public Guid HarvestId { get; set; }

    /// <summary>The harvest's lot code (DEC-83).</summary>
    public string LotCode { get; set; }

    public DateTime HarvestedAtUtc { get; set; }
    public int HarvestType { get; set; }
    public decimal TotalKg { get; set; }
    public long? DeadAtHarvest { get; set; }
    public long? FinalCount { get; set; }

    /// <summary>Whether the harvest's quality checks (shell, appendages, necrosis) were recorded (DEC-199).</summary>
    public bool QualityChecked { get; set; }
}

public class TraceSaleDto
{
    public Guid SaleId { get; set; }
    public string DispatchReceiptNo { get; set; }
    public DateOnly SaleDate { get; set; }
    public string CustomerName { get; set; }
    public decimal Kg { get; set; }
    public decimal? CustomerAcceptedKg { get; set; }

    /// <summary>This line's amount on the sale (DEC-168).</summary>
    public decimal Amount { get; set; }

    public int PaymentStatus { get; set; }
    public string Transporter { get; set; }
    public string DriverName { get; set; }
    public string PlateNo { get; set; }
    public DateTime? LoadedAtUtc { get; set; }
    public string Destination { get; set; }
    public string LocalTransportPermitNo { get; set; }
    public string TemperatureNote { get; set; }
}

public class TraceDisposalDto
{
    public int Reason { get; set; }
    public decimal Kg { get; set; }
    public string Note { get; set; }
}

/// <summary>One thing a trace can start from (DEC-199): a harvest lot, a dispatch, a feed or treatment lot, a fry delivery, a batch.</summary>
public class TraceSearchResultDto
{
    /// <summary>lot, dispatch, stockLot, fryDelivery or batch.</summary>
    public string Kind { get; set; }
    public string Label { get; set; }
    public string Detail { get; set; }
    /// <summary>The harvest lot code, for kind lot and dispatch (one per lot on the dispatch).</summary>
    public string LotCode { get; set; }
    /// <summary>The record's id: the stock lot, fry delivery, batch or sale.</summary>
    public Guid? Id { get; set; }
}

public class GetRecallInput
{
    /// <summary>stockLot or fryDelivery.</summary>
    public string Source { get; set; }
    public Guid Id { get; set; }
}

/// <summary>
/// A recall list (DEC-199): from a feed or treatment lot, or a fry delivery, every batch that received it, every harvest lot that
/// can contain it, and every customer those lots went to.
/// </summary>
public class RecallDto
{
    public string Source { get; set; }
    public Guid Id { get; set; }
    public string Title { get; set; }
    public string Detail { get; set; }
    public DateTime GeneratedAtUtc { get; set; }
    public List<RecallBatchDto> Batches { get; set; } = new();
    public List<RecallLotDto> Lots { get; set; } = new();
    public List<RecallCustomerDto> Customers { get; set; } = new();
    public decimal HarvestedKg { get; set; }
    public decimal SoldKg { get; set; }
    public decimal NotSoldKg { get; set; }
    public decimal UnaccountedKg { get; set; }
}

public class RecallBatchDto
{
    public Guid BatchId { get; set; }
    public string PondCode { get; set; }
    public string BatchCode { get; set; }
    public string CycleCode { get; set; }
    /// <summary>How it got this input: "42.5 kg fed, Oct 1 to Oct 15", "3 L applied Oct 20", "120,000 PL stocked".</summary>
    public string Received { get; set; }
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
}

public class RecallLotDto
{
    public Guid HarvestId { get; set; }
    public string LotCode { get; set; }
    public string PondCode { get; set; }
    public DateTime HarvestedAtUtc { get; set; }
    public decimal Kg { get; set; }
    public decimal SoldKg { get; set; }
    public decimal NotSoldKg { get; set; }
    public decimal UnaccountedKg { get; set; }
}

public class RecallCustomerDto
{
    public string CustomerName { get; set; }
    public string ContactPerson { get; set; }
    public string Phone { get; set; }
    public Guid SaleId { get; set; }
    public string DispatchReceiptNo { get; set; }
    public DateOnly SaleDate { get; set; }
    public string LotCode { get; set; }
    public decimal Kg { get; set; }
}
