using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Common;
using Capstone.Domain;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Inventory;

public class InventoryItemDto
{
    public Guid Id { get; set; }
    public InventoryCategory Category { get; set; }

    [StringLength(InventoryItem.MaxShortLength)]
    public string Brand { get; set; }

    [Required, StringLength(InventoryItem.MaxNameLength)]
    public string ProductName { get; set; }

    /// <summary>The farm's short code for the product, e.g. N314 (DEC-98); optional.</summary>
    [StringLength(InventoryItem.MaxCodeLength)]
    public string Code { get; set; }

    [StringLength(50)]
    public string FeedType { get; set; }

    [Required]
    public string Unit { get; set; } = "kg";

    [Range(0, 100000000)]
    public decimal? ReorderLevel { get; set; }

    public bool IsActive { get; set; } = true;

    /// <summary>Base units per container/pack, e.g. 20 (kg per sack); receipts can be entered in containers/packs (DEC-68).</summary>
    [Range(0.001, 100000)]
    public decimal? PackSize { get; set; }

    /// <summary>Container/package label (e.g. sack, pack, container, bag, bottle). Defaults by category when blank.</summary>
    [StringLength(InventoryItem.MaxPackLabelLength)]
    public string PackLabel { get; set; }

    [Range(0, 365)]
    public int? DefaultWithdrawalDays { get; set; }

    // Read-only
    public decimal QuantityOnHand { get; set; }
    public bool IsLowStock { get; set; }
    public bool IsNegativeStock { get; set; }
    public int LotCount { get; set; }
    public string DisplayName { get; set; }
}

public class InventoryLotDto
{
    public Guid Id { get; set; }
    public Guid ItemId { get; set; }
    public string ItemName { get; set; }
    public InventoryCategory Category { get; set; }
    public string Unit { get; set; }
    public string LotNumber { get; set; }
    public DateOnly ReceivedDate { get; set; }
    public DateOnly? ExpiryDate { get; set; }
    public string Supplier { get; set; }

    /// <summary>The supplier on the Suppliers tab (DEC-247).</summary>
    public Guid? SupplierId { get; set; }

    public decimal? UnitCost { get; set; }

    /// <summary>What the receipt brought in (its receipt movements), for the Receipts list (DEC-159).</summary>
    public decimal QuantityReceived { get; set; }

    public decimal QuantityOnHand { get; set; }
    public bool NeedsReconciliation { get; set; }
    public bool IsNegative { get; set; }
    public bool IsExpired { get; set; }

    /// <summary>The receipt page this lot belongs to (DEC-246): its receipt id, or the lot's own id for an older lot.</summary>
    public Guid ReceiptKey { get; set; }
}

public class StockMovementDto
{
    public Guid Id { get; set; }
    public Guid LotId { get; set; }
    public string LotNumber { get; set; }
    public string ItemName { get; set; }
    public string Unit { get; set; }
    public DateTime MovementDateUtc { get; set; }
    public StockMovementType Type { get; set; }
    public decimal Quantity { get; set; }
    public decimal? UnitCost { get; set; }
    public string Reason { get; set; }
    public Guid? SourceLogId { get; set; }
    public Guid? FeedingSessionId { get; set; }

    /// <summary>What the usage (or its reversal) came from, e.g. "AM feeding, 2026-10-22" or "Stock application".</summary>
    public string Source { get; set; }

    public Guid? BatchId { get; set; }
    public string BatchCode { get; set; }
    public decimal RunningBalance { get; set; }
    public string RecordedBy { get; set; }
}

public class RecordReceiptInput
{
    public Guid ItemId { get; set; }

    [Required, StringLength(InventoryLot.MaxLotLength)]
    public string LotNumber { get; set; }

    public DateOnly ReceivedDate { get; set; }
    public DateOnly? ExpiryDate { get; set; }

    /// <summary>The supplier chosen from the list (DEC-247). Takes precedence over Supplier.</summary>
    public Guid? SupplierId { get; set; }

    /// <summary>A supplier typed by name: matched to the farm's suppliers ignoring case and spacing, or added as a new one.</summary>
    [StringLength(StockSupplier.MaxNameLength)]
    public string Supplier { get; set; }

    /// <summary>Quantity in the item's unit. Leave 0 when entering packs.</summary>
    [Range(0, 100000000)]
    public decimal Quantity { get; set; }

    /// <summary>Number of packs (DEC-68); quantity = packs × the item's pack size, stored in the base unit.</summary>
    [Range(0, 1000000)]
    public decimal? PackCount { get; set; }

    /// <summary>Cost per base unit.</summary>
    [Range(0, 100000000)]
    public decimal? UnitCost { get; set; }

    /// <summary>
    /// The amount on the supplier's receipt for this item (DEC-163); the cost per base unit is worked out from it. Use
    /// instead of UnitCost.
    /// </summary>
    [Range(0, 1000000000)]
    public decimal? LineTotal { get; set; }

    [StringLength(StockMovement.MaxReasonLength)]
    public string Note { get; set; }
}

/// <summary>One supplier receipt with one line per item (DEC-163): the receipt number, date and supplier are shared.</summary>
public class RecordReceiptLinesInput
{
    [Required, StringLength(InventoryLot.MaxLotLength)]
    public string LotNumber { get; set; }

    public DateOnly ReceivedDate { get; set; }

    /// <summary>The supplier chosen from the list (DEC-247). Takes precedence over Supplier.</summary>
    public Guid? SupplierId { get; set; }

    [StringLength(StockSupplier.MaxNameLength)]
    public string Supplier { get; set; }

    [StringLength(StockMovement.MaxReasonLength)]
    public string Note { get; set; }

    /// <summary>
    /// DEC-245: Feed Stocks and Pond Stocks are received on separate receipts. When given, every line must be of this
    /// category; when omitted, the lines must still all be of one category.
    /// </summary>
    public InventoryCategory? Category { get; set; }

    public List<ReceiptLineInput> Lines { get; set; } = new();
}

public class ReceiptLineInput
{
    public Guid ItemId { get; set; }
    public DateOnly? ExpiryDate { get; set; }

    [Range(0, 100000000)]
    public decimal Quantity { get; set; }

    [Range(0, 1000000)]
    public decimal? PackCount { get; set; }

    /// <summary>The amount on the receipt for this line, in pesos; empty when the receipt shows no price.</summary>
    [Range(0, 1000000000)]
    public decimal? LineTotal { get; set; }
}

public class RecordAdjustmentInput
{
    public Guid LotId { get; set; }

    /// <summary>Signed quantity: positive adds stock, negative removes it.</summary>
    public decimal Quantity { get; set; }

    [Required, StringLength(StockMovement.MaxReasonLength)]
    public string Reason { get; set; }

    public DateOnly? Date { get; set; }
}

public class ReceiptResultDto
{
    public Guid LotId { get; set; }
    /// <summary>The receipt the lot was saved on (DEC-246); the receipt page opens by it.</summary>
    public Guid ReceiptId { get; set; }
    public Guid MovementId { get; set; }
    public decimal QuantityOnHand { get; set; }
    public decimal? UnitCost { get; set; }
}

public class LotOptionDto
{
    public Guid LotId { get; set; }
    public Guid ItemId { get; set; }
    public InventoryCategory Category { get; set; }
    /// <summary>The item's type from the farm's presets (DEC-189), used to group the product picker.</summary>
    public string ItemType { get; set; }
    public string Label { get; set; }
    public string Unit { get; set; }
    public decimal QuantityOnHand { get; set; }
    public DateOnly? ExpiryDate { get; set; }
    public bool IsExpired { get; set; }

    /// <summary>The item's default withdrawal days (pre-filled on a treatment, DEC-57).</summary>
    public int? DefaultWithdrawalDays { get; set; }

    /// <summary>Tie-breaker for the pre-selection order; not sent to the client.</summary>
    internal DateOnly SortReceived { get; set; }
}

/// <summary>Feed and additive/supplement inventory (Refs 3.2, 3.3; D-14, D-19).</summary>
/// <summary>One item type the farm offers in a category (DEC-179), e.g. Feed Stocks › Starter or Pond Stocks › Lime.</summary>
public class InventoryItemTypeDto
{
    public InventoryCategory Category { get; set; }

    [Required, StringLength(50)]
    public string Name { get; set; }
}

public class SaveItemTypesInput
{
    public List<InventoryItemTypeDto> Types { get; set; } = new();
}

/// <summary>The farm's whole list of package units (DEC-225).</summary>
public class SavePackageUnitsInput
{
    public List<string> Units { get; set; } = new();
}

[AbpAuthorize(PermissionNames.Inventory)]
public class InventoryAppService : CapstoneAppServiceBase
{
    private readonly IRepository<InventoryItem, Guid> _items;
    private readonly IRepository<InventoryLot, Guid> _lots;
    private readonly IRepository<StockMovement, Guid> _movements;
    private readonly InventoryManager _inventory;
    private readonly IRepository<Production.PondBatch, Guid> _batches;
    private readonly IRepository<Production.FeedingSession, Guid> _sessions;
    private readonly IRepository<Production.ProductionLog, Guid> _logs;
    private readonly IRepository<Farms.FarmSettings, int> _settings;
    private readonly IRepository<Ponds.PondPreparationEntry, Guid> _preparationEntries;
    private readonly IRepository<Ponds.PondPreparationRound, Guid> _preparationRounds;
    private readonly IRepository<Ponds.Pond, Guid> _ponds;
    private readonly IRepository<StockSupplier, Guid> _suppliers;

    public InventoryAppService(IRepository<InventoryItem, Guid> items, IRepository<InventoryLot, Guid> lots,
        IRepository<StockMovement, Guid> movements, InventoryManager inventory, IRepository<Production.PondBatch, Guid> batches,
        IRepository<Production.FeedingSession, Guid> sessions, IRepository<Production.ProductionLog, Guid> logs,
        IRepository<Farms.FarmSettings, int> settings, IRepository<Ponds.PondPreparationEntry, Guid> preparationEntries,
        IRepository<Ponds.PondPreparationRound, Guid> preparationRounds, IRepository<Ponds.Pond, Guid> ponds,
        IRepository<StockSupplier, Guid> suppliers)
    {
        _suppliers = suppliers;
        _settings = settings;
        _preparationEntries = preparationEntries;
        _preparationRounds = preparationRounds;
        _ponds = ponds;
        _items = items;
        _lots = lots;
        _movements = movements;
        _inventory = inventory;
        _batches = batches;
        _sessions = sessions;
        _logs = logs;
    }

    public virtual async Task<List<InventoryItemDto>> GetItems()
    {
        var items = await _items.GetAll().AsNoTracking().OrderBy(i => i.Category).ThenBy(i => i.Brand).ThenBy(i => i.ProductName).ToListAsync();
        var onHand = await (from m in _movements.GetAll()
                            join l in _lots.GetAll() on m.LotId equals l.Id
                            group m by l.ItemId into g
                            select new { ItemId = g.Key, Qty = g.Sum(x => x.Quantity) }).ToDictionaryAsync(x => x.ItemId, x => x.Qty);
        var lotCounts = await _lots.GetAll().GroupBy(l => l.ItemId).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N);

        return items.Select(i =>
        {
            var qty = onHand.TryGetValue(i.Id, out var q) ? q : 0m;
            return new InventoryItemDto
            {
                Id = i.Id, Category = i.Category, Brand = i.Brand, ProductName = i.ProductName, Code = i.Code, FeedType = i.FeedType,
                Unit = i.Unit, ReorderLevel = i.ReorderLevel, IsActive = i.IsActive,
                PackSize = i.PackSize, PackLabel = i.EffectivePackLabel, DefaultWithdrawalDays = i.DefaultWithdrawalDays,
                QuantityOnHand = qty, IsNegativeStock = qty < 0, IsLowStock = qty >= 0 && i.ReorderLevel.HasValue && qty <= i.ReorderLevel.Value,
                LotCount = lotCounts.TryGetValue(i.Id, out var n) ? n : 0, DisplayName = i.DisplayName,
            };
        }).ToList();
    }

    /// <summary>The farm's item types, by category (DEC-179). A farm with none saved gets the feed types.</summary>
    public virtual async Task<List<InventoryItemTypeDto>> GetItemTypes()
    {
        var settings = await _settings.FirstOrDefaultAsync(x => x.Id == Farm.TenantId);
        return ReadItemTypes(settings?.InventoryItemTypesJson);
    }

    /// <summary>Replaces the farm's item types. Items keep the type they were given, even when it leaves this list.</summary>
    [AbpAuthorize(PermissionNames.Inventory_Manage)]
    public virtual async Task<List<InventoryItemTypeDto>> SaveItemTypes(SaveItemTypesInput input)
    {
        var types = new List<InventoryItemTypeDto>();
        foreach (var t in input?.Types ?? new List<InventoryItemTypeDto>())
        {
            var name = NameText.Tidy(t?.Name);
            if (name.Length == 0)
            {
                continue;
            }
            if (name.Length > 50)
            {
                throw new UserFriendlyException($"'{name}' is too long. Use 50 characters or fewer.");
            }
            if (!Enum.IsDefined(typeof(InventoryCategory), t.Category))
            {
                throw new UserFriendlyException("Choose a category for each type.");
            }
            if (types.Any(x => x.Category == t.Category && string.Equals(x.Name, name, StringComparison.OrdinalIgnoreCase)))
            {
                throw new UserFriendlyException($"'{name}' is in the {InventoryItem.CategoryLabel(t.Category)} types twice. Remove one of them.");
            }
            types.Add(new InventoryItemTypeDto { Category = t.Category, Name = name });
        }
        if (types.GroupBy(x => x.Category).Any(g => g.Count() > 50))
        {
            throw new UserFriendlyException("A category can have up to 50 types.");
        }

        var settings = await _settings.FirstOrDefaultAsync(x => x.Id == Farm.TenantId)
            ?? throw new UserFriendlyException("Save the farm settings once before adding item types.");
        settings.InventoryItemTypesJson = System.Text.Json.JsonSerializer.Serialize(types);
        await CurrentUnitOfWork.SaveChangesAsync();
        return types;
    }

    private static List<InventoryItemTypeDto> ReadItemTypes(string json)
    {
        try
        {
            var list = System.Text.Json.JsonSerializer.Deserialize<List<InventoryItemTypeDto>>(
                string.IsNullOrWhiteSpace(json) ? Farms.FarmSettings.DefaultInventoryItemTypesJson : json) ?? new();
            // DEC-189: types saved under the former categories 3 to 5 are Pond Stock types now.
            foreach (var t in list.Where(t => !Enum.IsDefined(t.Category)))
            {
                t.Category = InventoryCategory.PondStock;
            }

            return list.GroupBy(t => (t.Category, (t.Name ?? string.Empty).Trim().ToLowerInvariant())).Select(g => g.First()).ToList();
        }
        catch (System.Text.Json.JsonException)
        {
            return System.Text.Json.JsonSerializer.Deserialize<List<InventoryItemTypeDto>>(Farms.FarmSettings.DefaultInventoryItemTypesJson);
        }
    }

    /// <summary>The package units the farm buys stock in (DEC-225). A farm with none saved gets the ten common ones.</summary>
    public virtual async Task<List<string>> GetPackageUnits()
    {
        var settings = await _settings.FirstOrDefaultAsync(x => x.Id == Farm.TenantId);
        return ReadPackageUnits(settings?.PackageUnitsJson);
    }

    /// <summary>Replaces the farm's package units. Items keep the unit they were given, even when it leaves this list.</summary>
    [AbpAuthorize(PermissionNames.Inventory_Manage)]
    public virtual async Task<List<string>> SavePackageUnits(SavePackageUnitsInput input)
    {
        var units = new List<string>();
        foreach (var raw in input?.Units ?? new List<string>())
        {
            var name = NameText.Tidy(raw).ToLowerInvariant();
            if (name.Length == 0)
            {
                continue;
            }
            if (name.Length > InventoryItem.MaxPackLabelLength)
            {
                throw new UserFriendlyException($"'{name}' is too long. Use {InventoryItem.MaxPackLabelLength} characters or fewer.");
            }
            if (units.Contains(name))
            {
                throw new UserFriendlyException($"'{name}' is in the package units twice. Remove one of them.");
            }
            units.Add(name);
        }
        if (units.Count == 0)
        {
            throw new UserFriendlyException("Keep at least one package unit.");
        }
        if (units.Count > MaxPackageUnits)
        {
            throw new UserFriendlyException($"The farm can have up to {MaxPackageUnits} package units.");
        }

        var settings = await _settings.FirstOrDefaultAsync(x => x.Id == Farm.TenantId)
            ?? throw new UserFriendlyException("Save the farm settings once before changing package units.");
        settings.PackageUnitsJson = System.Text.Json.JsonSerializer.Serialize(units);
        await CurrentUnitOfWork.SaveChangesAsync();
        return units;
    }

    private const int MaxPackageUnits = 30;

    private static List<string> ReadPackageUnits(string json)
    {
        try
        {
            var list = System.Text.Json.JsonSerializer.Deserialize<List<string>>(
                string.IsNullOrWhiteSpace(json) ? Farms.FarmSettings.DefaultPackageUnitsJson : json) ?? new();
            var units = list.Select(u => NameText.Tidy(u).ToLowerInvariant()).Where(u => u.Length > 0).Distinct().ToList();
            return units.Count > 0 ? units : System.Text.Json.JsonSerializer.Deserialize<List<string>>(Farms.FarmSettings.DefaultPackageUnitsJson);
        }
        catch (System.Text.Json.JsonException)
        {
            return System.Text.Json.JsonSerializer.Deserialize<List<string>>(Farms.FarmSettings.DefaultPackageUnitsJson);
        }
    }

    [AbpAuthorize(PermissionNames.Inventory_Manage)]
    public virtual async Task<Guid> SaveItem(InventoryItemDto input)
    {
        if (!Enum.IsDefined(input.Category))
        {
            throw new UserFriendlyException("Choose Feed Stocks or Pond Stocks.");
        }

        if (!Units.IsValidInventoryUnit(input.Unit))
        {
            throw new UserFriendlyException($"Unit must be one of: {string.Join(", ", Units.InventoryUnits)}.");
        }

        var brand = NameText.Tidy(input.Brand);
        var product = NameText.Tidy(input.ProductName);
        var clash = await _items.GetAll().Where(i => i.Brand == brand && i.ProductName == product && i.Id != input.Id).Select(i => (bool?)i.IsActive).FirstOrDefaultAsync();
        if (clash.HasValue)
        {
            throw new UserFriendlyException(NameText.Taken("The item", $"{brand} {product}".Trim(), !clash.Value));
        }

        InventoryItem item;
        if (input.Id == Guid.Empty)
        {
            item = new InventoryItem();
        }
        else
        {
            item = await _items.GetAsync(input.Id);
            if (item.Unit != input.Unit && await _lots.GetAll().AnyAsync(l => l.ItemId == item.Id))
            {
                throw new UserFriendlyException("The unit cannot change after stock receipts have been recorded.");
            }
        }

        item.Category = input.Category;
        item.Brand = brand;
        item.ProductName = product;
        item.Code = string.IsNullOrWhiteSpace(input.Code) ? null : input.Code.Trim().ToUpperInvariant();
        // DEC-179: every category may have a type (feeds always could); it is free text, suggested from the farm's list.
        item.FeedType = string.IsNullOrWhiteSpace(input.FeedType) ? null : input.FeedType.Trim();
        item.Unit = input.Unit;
        item.ReorderLevel = input.ReorderLevel;
        item.IsActive = input.IsActive;
        item.PackSize = input.PackSize;
        // DEC-225: a package unit from the farm's list; an item keeps its own unit after it leaves the list.
        var packLabel = string.IsNullOrWhiteSpace(input.PackLabel) ? null : NameText.Tidy(input.PackLabel).ToLowerInvariant();
        if (packLabel != null && packLabel != item.PackLabel?.Trim().ToLowerInvariant() && !(await GetPackageUnits()).Contains(packLabel))
        {
            throw new UserFriendlyException($"'{packLabel}' is not one of the farm's package units. Choose one from the list, or add it under Farm › Settings › Item types.");
        }
        item.PackLabel = packLabel ?? InventoryItem.DefaultPackLabel(input.Category);
        // DEC-226: a withdrawal period belongs to Pond Stocks (treatments); a feed never has one.
        item.DefaultWithdrawalDays = input.Category == InventoryCategory.PondStock ? input.DefaultWithdrawalDays : null;
        return input.Id == Guid.Empty ? await _items.InsertAndGetIdAsync(item) : item.Id;
    }

    [AbpAuthorize(PermissionNames.Inventory_Manage)]
    public virtual async Task SetItemActive(SetActiveInput input)
    {
        var item = await _items.GetAsync(input.Id);
        item.IsActive = input.IsActive;
    }

    public virtual async Task<List<InventoryLotDto>> GetLots(Guid? itemId)
    {
        var today = await Farm.GetTodayAsync();
        var lots = await _lots.GetAll().AsNoTracking().Include(l => l.Item)
            .Where(l => !itemId.HasValue || l.ItemId == itemId)
            .OrderBy(l => l.Item.ProductName).ThenBy(l => l.ReceivedDate).ToListAsync();
        var qty = await _inventory.GetLotQuantitiesAsync(lots.Select(l => l.Id));
        var lotIds = lots.Select(l => l.Id).ToList();
        var received = await _movements.GetAll().AsNoTracking()
            .Where(m => lotIds.Contains(m.LotId) && m.Type == StockMovementType.Receipt)
            .GroupBy(m => m.LotId).Select(g => new { g.Key, Kg = g.Sum(m => m.Quantity) })
            .ToDictionaryAsync(x => x.Key, x => x.Kg);
        return lots.Select(l =>
        {
            var q = qty.TryGetValue(l.Id, out var v) ? v : 0m;
            return new InventoryLotDto
            {
                Id = l.Id, ItemId = l.ItemId, ItemName = l.Item.DisplayName, Category = l.Item.Category, Unit = l.Item.Unit, LotNumber = l.LotNumber,
                ReceivedDate = l.ReceivedDate, ExpiryDate = l.ExpiryDate, Supplier = l.Supplier, SupplierId = l.SupplierId, UnitCost = l.UnitCost, QuantityOnHand = q,
                QuantityReceived = received.TryGetValue(l.Id, out var r) ? r : 0m,
                NeedsReconciliation = l.NeedsReconciliation, IsNegative = q < 0, IsExpired = l.ExpiryDate.HasValue && l.ExpiryDate.Value < today,
                ReceiptKey = l.ReceiptId ?? l.Id,
            };
        }).ToList();
    }

    /// <summary>Stock receipts that logs can draw from (feed for feeding; supplements/chemicals for treatments and preparation).</summary>
    public virtual async Task<List<LotOptionDto>> GetLotOptions(InventoryCategory? category)
    {
        var lots = await _lots.GetAll().AsNoTracking().Include(l => l.Item)
            .Where(l => l.Item.IsActive)
            .Where(l => !category.HasValue || l.Item.Category == category)
            .ToListAsync();
        var qty = await _inventory.GetLotQuantitiesAsync(lots.Select(l => l.Id));
        var today = await Farm.GetTodayAsync();
        // DEC-68: lots with stock first, earliest expiry first (no expiry last), so forms pre-select the first option.
        return lots.Select(l =>
        {
            var q = qty.TryGetValue(l.Id, out var v) ? v : 0m;
            var expired = l.ExpiryDate.HasValue && l.ExpiryDate.Value < today;
            return new LotOptionDto
            {
                LotId = l.Id, ItemId = l.ItemId, Category = l.Item.Category, ItemType = l.Item.FeedType, Unit = l.Item.Unit, QuantityOnHand = q, ExpiryDate = l.ExpiryDate, IsExpired = expired,
                DefaultWithdrawalDays = l.Item.DefaultWithdrawalDays,
                Label = $"{l.Item.DisplayName} — receipt {l.LotNumber} ({q:0.###} {l.Item.Unit}{(l.ExpiryDate.HasValue ? $", {(expired ? "expired" : "exp.")} {l.ExpiryDate:MMM d, yyyy}" : "")})",
                SortReceived = l.ReceivedDate,
            };
        })
        .OrderBy(o => o.QuantityOnHand > 0 ? 0 : 1)
        .ThenBy(o => o.ExpiryDate ?? DateOnly.MaxValue)
        .ThenBy(o => o.SortReceived)
        .ToList();
    }

    /// <summary>Stock receipt (AC-05): creates the receipt batch when new; a unit cost generates an expense transaction.</summary>
    [AbpAuthorize(PermissionNames.Inventory_Manage)]
    public virtual Task<ReceiptResultDto> RecordReceipt(RecordReceiptInput input) => RecordLotAsync(input, Guid.NewGuid());

    private async Task<ReceiptResultDto> RecordLotAsync(RecordReceiptInput input, Guid receiptId)
    {
        var item = await _items.FirstOrDefaultAsync(i => i.Id == input.ItemId) ?? throw new UserFriendlyException("Item not found.");
        // DEC-187: stock is received on or before today, and its expiry date is not before the day it came in.
        if (input.ReceivedDate > await Farm.GetTodayAsync())
        {
            throw new UserFriendlyException("The date received cannot be in the future.");
        }

        if (input.ExpiryDate.HasValue && input.ExpiryDate.Value < input.ReceivedDate)
        {
            throw new UserFriendlyException($"The expiry date of {item.DisplayName} is before the day it was received. Check the date on the label.");
        }

        var lotNumber = input.LotNumber.Trim();
        var packLabel = item.EffectivePackLabel;
        // One receipt creates one stock batch; more stock of the same product uses a new receipt number (lot-based cost, spec Section 5).
        if (await _lots.GetAll().AnyAsync(l => l.ItemId == item.Id && l.LotNumber == lotNumber))
        {
            throw new UserFriendlyException($"Receipt {lotNumber} of {item.DisplayName} already exists. Record new stock under a new receipt number.");
        }

        // DEC-68: a receipt in containers/packs/sacks is stored in the item's base unit.
        var quantity = input.Quantity;
        var unitCost = input.UnitCost;
        if (input.PackCount.HasValue)
        {
            if (!item.PackSize.HasValue)
            {
                throw new UserFriendlyException($"{item.DisplayName} has no {packLabel} size. Set one on the item or enter the quantity in {item.Unit}.");
            }

            if (input.PackCount <= 0)
            {
                throw new UserFriendlyException($"The number of {packLabel}s must be greater than zero.");
            }

            quantity = input.PackCount.Value * item.PackSize.Value;
        }

        if (quantity <= 0)
        {
            throw new UserFriendlyException("The quantity must be greater than zero.");
        }

        // DEC-163: the amount on the receipt for this item, spread over what came in.
        if (input.LineTotal.HasValue)
        {
            if (input.UnitCost.HasValue)
            {
                throw new UserFriendlyException("Give the amount on the receipt, or the cost per unit, not both.");
            }

            unitCost = Math.Round(input.LineTotal.Value / quantity, 4, MidpointRounding.AwayFromZero);
        }

        var supplier = await StockSuppliers.ResolveAsync(_suppliers, CurrentUnitOfWork, input.SupplierId, input.Supplier);
        var lot = new InventoryLot
        {
            ItemId = item.Id, Item = item, LotNumber = lotNumber, ReceivedDate = input.ReceivedDate, ExpiryDate = input.ExpiryDate,
            Supplier = supplier?.Name, SupplierId = supplier?.Id, ReceiptId = receiptId,
        };
        lot.Id = await _lots.InsertAndGetIdAsync(lot);

        var zone = await Farm.GetTimeZoneAsync();
        var when = FarmClock.StartOfDayUtc(input.ReceivedDate, zone).AddHours(12);
        var movement = await _inventory.RecordReceiptAsync(lot, quantity, unitCost, input.ReceivedDate, when, input.Note);
        await CurrentUnitOfWork.SaveChangesAsync();
        return new ReceiptResultDto
        {
            LotId = lot.Id, MovementId = movement.Id, ReceiptId = receiptId,
            QuantityOnHand = await _inventory.GetLotQuantityAsync(lot.Id), UnitCost = lot.UnitCost,
        };
    }

    /// <summary>
    /// One supplier receipt with several items (DEC-163). Each line becomes that item's stock under the receipt number, with
    /// its cost per unit worked out from the line's amount. All lines save together, or none does.
    /// </summary>
    [AbpAuthorize(PermissionNames.Inventory_Manage)]
    public virtual async Task<List<ReceiptResultDto>> RecordReceiptLines(RecordReceiptLinesInput input)
    {
        var lines = input.Lines ?? new List<ReceiptLineInput>();
        if (lines.Count == 0)
        {
            throw new UserFriendlyException("Add at least one item to the receipt.");
        }

        if (lines.GroupBy(l => l.ItemId).Any(g => g.Count() > 1))
        {
            throw new UserFriendlyException("Each item can be on a receipt once. Add up its quantities on one line.");
        }

        // DEC-245: one receipt holds one category, so feed and pond stock receipts are recorded and listed apart.
        var itemIds = lines.Select(l => l.ItemId).Distinct().ToList();
        var categories = await _items.GetAll().Where(i => itemIds.Contains(i.Id)).Select(i => i.Category).Distinct().ToListAsync();
        if (categories.Count > 1)
        {
            throw new UserFriendlyException("Feed Stocks and Pond Stocks are recorded on separate receipts. Record the feeds on a feed receipt and the rest on a pond stock receipt; both can use the supplier's receipt number.");
        }

        if (input.Category.HasValue && categories.Count == 1 && categories[0] != input.Category.Value)
        {
            throw new UserFriendlyException(input.Category.Value == InventoryCategory.Feed
                ? "This is a feed receipt: choose Feed Stocks items only."
                : "This is a pond stock receipt: choose Pond Stocks items only.");
        }

        var supplier = await StockSuppliers.ResolveAsync(_suppliers, CurrentUnitOfWork, input.SupplierId, input.Supplier);
        var receiptId = Guid.NewGuid();
        var results = new List<ReceiptResultDto>();
        foreach (var l in lines)
        {
            results.Add(await RecordLotAsync(new RecordReceiptInput
            {
                ItemId = l.ItemId, LotNumber = input.LotNumber, ReceivedDate = input.ReceivedDate, ExpiryDate = l.ExpiryDate, SupplierId = supplier?.Id,
                Quantity = l.Quantity, PackCount = l.PackCount, LineTotal = l.LineTotal, Note = input.Note,
            }, receiptId));
        }

        return results;
    }

    [AbpAuthorize(PermissionNames.Inventory_Manage)]
    public virtual async Task<decimal> RecordAdjustment(RecordAdjustmentInput input)
    {
        var lot = await _inventory.GetLotWithItemAsync(input.LotId);
        var zone = await Farm.GetTimeZoneAsync();
        // DEC-187: a count is made on or before today, and not before the stock came in.
        if (input.Date.HasValue && input.Date.Value > await Farm.GetTodayAsync())
        {
            throw new UserFriendlyException("The adjustment date cannot be in the future.");
        }

        if (input.Date.HasValue && input.Date.Value < lot.ReceivedDate)
        {
            throw new UserFriendlyException($"The adjustment date cannot be before the stock was received ({lot.ReceivedDate:MMM d, yyyy}).");
        }

        var when = input.Date.HasValue ? FarmClock.StartOfDayUtc(input.Date.Value, zone).AddHours(12) : DateTime.UtcNow;
        await _inventory.RecordAdjustmentAsync(lot, input.Quantity, input.Reason.Trim(), when);
        await CurrentUnitOfWork.SaveChangesAsync();
        return await _inventory.GetLotQuantityAsync(lot.Id);
    }

    /// <summary>
    /// Clears a lot's shortfall flag once its stock has been adjusted (DEC-237): while the lot is still below zero, the shortfall
    /// is not reconciled, so the flag stays and the person is told to count the stock and record an adjustment first.
    /// </summary>
    [AbpAuthorize(PermissionNames.Inventory_Manage)]
    public virtual async Task ClearReconciliationFlag(IdInput input)
    {
        var lot = await _inventory.GetLotWithItemAsync(input.Id);
        var onHand = await _inventory.GetLotQuantityAsync(lot.Id);
        if (onHand < 0)
        {
            throw new UserFriendlyException(
                $"Not marked reconciled: lot {lot.LotNumber} still shows {onHand:0.###} {lot.Item?.Unit} on hand. " +
                "Count the stock and record the adjustment with Adjust stock, then mark it reconciled.");
        }

        lot.NeedsReconciliation = false;
    }

    public virtual async Task<List<StockMovementDto>> GetMovements(Guid lotId)
    {
        var lot = await _inventory.GetLotWithItemAsync(lotId);
        var list = await _movements.GetAll().AsNoTracking().Where(m => m.LotId == lotId).OrderBy(m => m.MovementDateUtc).ThenBy(m => m.CreationTime).ToListAsync();
        var batchIds = list.Where(m => m.BatchId.HasValue).Select(m => m.BatchId.Value).Distinct().ToList();
        var batchCodes = await _batches.GetAll().AsNoTracking().Where(b => batchIds.Contains(b.Id)).ToDictionaryAsync(b => b.Id, b => b.BatchCode);
        var names = await GetUserNamesAsync(list.Select(m => m.CreatorUserId));

        // Voided sources are included: their reversals still appear in the ledger.
        var sessionIds = list.Where(m => m.FeedingSessionId.HasValue).Select(m => m.FeedingSessionId.Value).Distinct().ToList();
        var sessions = await _sessions.GetAll().IgnoreQueryFilters().AsNoTracking().Where(x => sessionIds.Contains(x.Id))
            .ToDictionaryAsync(x => x.Id, x => Capstone.Production.FeedingSchedule.Label(x.Session) + $", {x.FeedDate:MMM d, yyyy}");
        var logIds = list.Where(m => m.SourceLogId.HasValue).Select(m => m.SourceLogId.Value).Distinct().ToList();
        var logs = await _logs.GetAll().IgnoreQueryFilters().AsNoTracking().Where(x => logIds.Contains(x.Id))
            .ToDictionaryAsync(x => x.Id, x => Logbooks.LogAppService.Describe(x.LogType));
        var entryIds = list.Where(m => m.PreparationEntryId.HasValue).Select(m => m.PreparationEntryId.Value).Distinct().ToList();
        var preparation = await (from e in _preparationEntries.GetAll().IgnoreQueryFilters().AsNoTracking()
                                 join r in _preparationRounds.GetAll() on e.RoundId equals r.Id
                                 join p in _ponds.GetAll() on r.PondId equals p.Id
                                 where entryIds.Contains(e.Id)
                                 select new { e.Id, p.PondCode }).ToDictionaryAsync(x => x.Id, x => $"Pond preparation, {x.PondCode}");
        string SourceOf(StockMovement m) =>
            m.FeedingSessionId.HasValue && sessions.TryGetValue(m.FeedingSessionId.Value, out var s) ? s
            : m.SourceLogId.HasValue && logs.TryGetValue(m.SourceLogId.Value, out var l) ? char.ToUpperInvariant(l[0]) + l[1..]
            : m.PreparationEntryId.HasValue && preparation.TryGetValue(m.PreparationEntryId.Value, out var pr) ? pr
            : null;

        decimal running = 0;
        var result = new List<StockMovementDto>();
        foreach (var m in list)
        {
            running += m.Quantity;
            result.Add(new StockMovementDto
            {
                Id = m.Id, LotId = m.LotId, LotNumber = lot.LotNumber, ItemName = lot.Item.DisplayName, Unit = lot.Item.Unit, MovementDateUtc = m.MovementDateUtc,
                Type = m.Type, Quantity = m.Quantity, UnitCost = m.UnitCost, Reason = m.Reason, SourceLogId = m.SourceLogId,
                FeedingSessionId = m.FeedingSessionId, Source = SourceOf(m), BatchId = m.BatchId,
                BatchCode = m.BatchId.HasValue && batchCodes.TryGetValue(m.BatchId.Value, out var code) ? code : null,
                RunningBalance = running, RecordedBy = NameOf(names, m.CreatorUserId),
            });
        }

        return result;
    }
}
