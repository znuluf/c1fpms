using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Domain;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace Capstone.Inventory;

/// <summary>One supplier receipt (DEC-246): its lines are the lots that came in on it.</summary>
public class StockReceiptDto
{
    /// <summary>The receipt's id, or for a receipt recorded before DEC-246 the id of its first lot.</summary>
    public Guid Id { get; set; }

    public string Number { get; set; }
    public DateOnly ReceivedDate { get; set; }
    public string Supplier { get; set; }

    /// <summary>The supplier on the Suppliers tab (DEC-247); null when the receipt names none.</summary>
    public Guid? SupplierId { get; set; }

    public InventoryCategory Category { get; set; }
    public string Note { get; set; }
    public int ItemCount { get; set; }

    /// <summary>The items on it, in order, for the list.</summary>
    public string ItemNames { get; set; }

    /// <summary>The sum of the line amounts that have a cost; see HasMissingCost.</summary>
    public decimal Total { get; set; }

    public bool HasMissingCost { get; set; }

    /// <summary>Some of its stock was used or adjusted, so the date cannot change and it cannot be voided.</summary>
    public bool IsUsed { get; set; }

    public DateTime CreationTime { get; set; }
    public string RecordedBy { get; set; }
    public List<InventoryLotDto> Lines { get; set; } = new();
}

public class UpdateStockReceiptInput
{
    public Guid Id { get; set; }

    [Required, StringLength(InventoryLot.MaxLotLength)]
    public string Number { get; set; }

    public DateOnly ReceivedDate { get; set; }

    /// <summary>The supplier chosen from the list (DEC-247). Takes precedence over Supplier.</summary>
    public Guid? SupplierId { get; set; }

    /// <summary>A supplier typed by name: matched to the list ignoring case and spacing, or added to it.</summary>
    [StringLength(StockSupplier.MaxNameLength)]
    public string Supplier { get; set; }

    [StringLength(StockMovement.MaxReasonLength)]
    public string Note { get; set; }
}

public class VoidStockReceiptInput
{
    public Guid Id { get; set; }

    [Required, StringLength(InventoryLot.MaxVoidReasonLength)]
    public string Reason { get; set; }
}

/// <summary>
/// Stock receipts as the supplier wrote them (DEC-246): one row per receipt, its page, corrections and voiding, the warning
/// for a receipt number entered again.
/// </summary>
[AbpAuthorize(PermissionNames.Inventory)]
public class StockReceiptAppService : CapstoneAppServiceBase
{
    private readonly IRepository<InventoryLot, Guid> _lots;
    private readonly IRepository<StockMovement, Guid> _movements;
    private readonly InventoryManager _inventory;
    private readonly IRepository<StockSupplier, Guid> _suppliers;

    public StockReceiptAppService(IRepository<InventoryLot, Guid> lots, IRepository<StockMovement, Guid> movements, InventoryManager inventory,
        IRepository<StockSupplier, Guid> suppliers)
    {
        _lots = lots;
        _movements = movements;
        _inventory = inventory;
        _suppliers = suppliers;
    }

    /// <summary>Every receipt, newest first.</summary>
    public virtual async Task<List<StockReceiptDto>> GetAll()
    {
        await StockSuppliers.LinkReceiptsAsync(_lots, _suppliers, CurrentUnitOfWork);
        var lots = await _lots.GetAll().AsNoTracking().Include(l => l.Item).ToListAsync();
        var receipts = await SummarizeAsync(lots, withLines: false);
        return receipts.OrderByDescending(r => r.ReceivedDate).ThenByDescending(r => r.CreationTime).ToList();
    }

    public virtual async Task<StockReceiptDto> Get(Guid id)
    {
        var lots = await FindAsync(id, tracked: false);
        return (await SummarizeAsync(lots, withLines: true)).Single();
    }

    /// <summary>
    /// Receipts of this category already saved under the same number (DEC-246), so the form can warn before a receipt is
    /// entered twice. Feed and pond stock receipts may share a number, so the other category is not counted.
    /// </summary>
    public virtual async Task<List<StockReceiptDto>> GetSameNumber(string number, InventoryCategory category)
    {
        var n = (number ?? string.Empty).Trim();
        if (n.Length == 0)
        {
            return new List<StockReceiptDto>();
        }

        var lots = await _lots.GetAll().AsNoTracking().Include(l => l.Item).Where(l => l.LotNumber == n && l.Item.Category == category).ToListAsync();
        return await SummarizeAsync(lots, withLines: false);
    }

    /// <summary>
    /// Corrects a receipt's number, date, supplier or note on all its lines (DEC-246). The date changes only while none of
    /// its stock has been used or adjusted, since usage is dated after the stock came in.
    /// </summary>
    [AbpAuthorize(PermissionNames.Inventory_Manage)]
    public virtual async Task Update(UpdateStockReceiptInput input)
    {
        var lots = await FindAsync(input.Id, tracked: true);
        var number = (input.Number ?? string.Empty).Trim();
        if (number.Length == 0)
        {
            throw new UserFriendlyException("Enter the receipt number as printed.");
        }

        if (input.ReceivedDate > await Farm.GetTodayAsync())
        {
            throw new UserFriendlyException("The date received cannot be in the future.");
        }

        var lotIds = lots.Select(l => l.Id).ToList();
        var dateChanged = lots[0].ReceivedDate != input.ReceivedDate;
        if (dateChanged && await IsUsedAsync(lotIds))
        {
            throw new UserFriendlyException("Some of this stock has already been used or adjusted, so the date received cannot change. The number, supplier and note can still be corrected.");
        }

        foreach (var lot in lots)
        {
            if (lot.ExpiryDate.HasValue && lot.ExpiryDate.Value < input.ReceivedDate)
            {
                throw new UserFriendlyException($"{lot.Item.DisplayName} expires on {lot.ExpiryDate:MMM d, yyyy}, before {input.ReceivedDate:MMM d, yyyy}. Check the date received.");
            }

            if (lot.LotNumber != number && await _lots.GetAll().AnyAsync(l => l.ItemId == lot.ItemId && l.LotNumber == number && !lotIds.Contains(l.Id)))
            {
                throw new UserFriendlyException($"{lot.Item.DisplayName} already has a receipt numbered {number}. Check the number.");
            }
        }

        var supplier = await StockSuppliers.ResolveAsync(_suppliers, CurrentUnitOfWork, input.SupplierId, input.Supplier);
        var receiptId = lots[0].ReceiptId ?? input.Id;
        var zone = await Farm.GetTimeZoneAsync();
        var receipts = await _movements.GetAll().Where(m => lotIds.Contains(m.LotId) && m.Type == StockMovementType.Receipt).ToListAsync();
        foreach (var lot in lots)
        {
            lot.LotNumber = number;
            lot.ReceivedDate = input.ReceivedDate;
            lot.Supplier = supplier?.Name;
            lot.SupplierId = supplier?.Id;
            lot.ReceiptId = receiptId; // an older receipt keeps together once its number or date changes
        }

        foreach (var m in receipts)
        {
            m.Reason = string.IsNullOrWhiteSpace(input.Note) ? null : input.Note.Trim();
            if (dateChanged)
            {
                m.MovementDateUtc = FarmClock.StartOfDayUtc(input.ReceivedDate, zone).AddHours(12);
            }
        }
    }

    /// <summary>
    /// Voids a receipt entered by mistake (DEC-246): its lots and their receipt entries are removed with the reason, and the
    /// stock leaves the inventory. Refused once any of it was used or adjusted.
    /// </summary>
    [AbpAuthorize(PermissionNames.Inventory_Manage)]
    public virtual async Task Void(VoidStockReceiptInput input)
    {
        var reason = input.Reason?.Trim();
        if (string.IsNullOrEmpty(reason))
        {
            throw new UserFriendlyException("Say why this receipt is void.");
        }

        var lots = await FindAsync(input.Id, tracked: true);
        var lotIds = lots.Select(l => l.Id).ToList();
        if (await IsUsedAsync(lotIds))
        {
            throw new UserFriendlyException("Some of this stock has already been used or adjusted, so the receipt cannot be voided. Correct a wrong quantity with Adjust stock on the item's lot.");
        }

        foreach (var m in await _movements.GetAll().Where(m => lotIds.Contains(m.LotId)).ToListAsync())
        {
            await _movements.DeleteAsync(m);
        }

        // The reason is saved before the soft delete: deleting reloads the row, which would drop an unsaved change.
        foreach (var lot in lots)
        {
            lot.VoidReason = reason;
        }

        await CurrentUnitOfWork.SaveChangesAsync();
        foreach (var lot in lots)
        {
            await _lots.DeleteAsync(lot);
        }
    }

    // ---------------------------------------------------------------- helpers

    /// <summary>The lots of a receipt: by its id, or for an older receipt, the lots that share its first lot's number, date, supplier and category.</summary>
    private async Task<List<InventoryLot>> FindAsync(Guid id, bool tracked)
    {
        IQueryable<InventoryLot> query = _lots.GetAll().Include(l => l.Item);
        if (!tracked)
        {
            query = query.AsNoTracking();
        }

        var lots = await query.Where(l => l.ReceiptId == id).ToListAsync();
        if (lots.Count > 0)
        {
            return lots;
        }

        var first = await query.FirstOrDefaultAsync(l => l.Id == id)
                    ?? throw new UserFriendlyException("This receipt was not found. It may have been voided. Open Receipts to see the rest.");
        if (first.ReceiptId.HasValue)
        {
            return await query.Where(l => l.ReceiptId == first.ReceiptId).ToListAsync();
        }

        return await query.Where(l => l.ReceiptId == null && l.LotNumber == first.LotNumber && l.ReceivedDate == first.ReceivedDate
                                      && l.Supplier == first.Supplier && l.Item.Category == first.Item.Category).ToListAsync();
    }

    private Task<bool> IsUsedAsync(List<Guid> lotIds) =>
        _movements.GetAll().AnyAsync(m => lotIds.Contains(m.LotId) && m.Type != StockMovementType.Receipt);

    private async Task<List<StockReceiptDto>> SummarizeAsync(List<InventoryLot> lots, bool withLines)
    {
        if (lots.Count == 0)
        {
            return new List<StockReceiptDto>();
        }

        var lotIds = lots.Select(l => l.Id).ToList();
        var receiptMoves = await _movements.GetAll().AsNoTracking().Where(m => lotIds.Contains(m.LotId) && m.Type == StockMovementType.Receipt)
            .Select(m => new { m.LotId, m.Quantity, m.Reason }).ToListAsync();
        var received = receiptMoves.GroupBy(m => m.LotId).ToDictionary(g => g.Key, g => g.Sum(m => m.Quantity));
        var notes = receiptMoves.Where(m => !string.IsNullOrEmpty(m.Reason)).GroupBy(m => m.LotId).ToDictionary(g => g.Key, g => g.First().Reason);
        var used = (await _movements.GetAll().AsNoTracking().Where(m => lotIds.Contains(m.LotId) && m.Type != StockMovementType.Receipt)
            .Select(m => m.LotId).Distinct().ToListAsync()).ToHashSet();
        var onHand = withLines ? await _inventory.GetLotQuantitiesAsync(lotIds) : new Dictionary<Guid, decimal>();
        var today = await Farm.GetTodayAsync();
        var names = await GetUserNamesAsync(lots.Select(l => l.CreatorUserId).Distinct());

        return lots
            .GroupBy(l => l.ReceiptId.HasValue ? l.ReceiptId.Value.ToString() : $"{(int)l.Item.Category}|{l.LotNumber}|{l.ReceivedDate:yyyy-MM-dd}|{l.Supplier}")
            .Select(g =>
            {
                var ordered = g.OrderBy(l => l.CreationTime).ThenBy(l => l.Id).ToList();
                var first = ordered[0];
                decimal Received(InventoryLot l) => received.TryGetValue(l.Id, out var q) ? q : 0m;
                return new StockReceiptDto
                {
                    Id = first.ReceiptId ?? first.Id, Number = first.LotNumber, ReceivedDate = first.ReceivedDate, Supplier = first.Supplier, SupplierId = first.SupplierId,
                    Category = first.Item.Category, Note = ordered.Select(l => notes.TryGetValue(l.Id, out var n) ? n : null).FirstOrDefault(n => n != null),
                    ItemCount = ordered.Count, ItemNames = string.Join(", ", ordered.Select(l => l.Item.DisplayName)),
                    Total = Math.Round(ordered.Where(l => l.UnitCost.HasValue).Sum(l => Received(l) * l.UnitCost.Value), 2),
                    HasMissingCost = ordered.Any(l => !l.UnitCost.HasValue),
                    IsUsed = ordered.Any(l => used.Contains(l.Id)),
                    CreationTime = first.CreationTime, RecordedBy = NameOf(names, first.CreatorUserId),
                    Lines = withLines
                        ? ordered.Select(l =>
                        {
                            var q = onHand.TryGetValue(l.Id, out var v) ? v : 0m;
                            return new InventoryLotDto
                            {
                                Id = l.Id, ItemId = l.ItemId, ItemName = l.Item.DisplayName, Category = l.Item.Category, Unit = l.Item.Unit, LotNumber = l.LotNumber,
                                ReceivedDate = l.ReceivedDate, ExpiryDate = l.ExpiryDate, Supplier = l.Supplier, SupplierId = l.SupplierId, UnitCost = l.UnitCost, QuantityOnHand = q,
                                QuantityReceived = Received(l), NeedsReconciliation = l.NeedsReconciliation, IsNegative = q < 0,
                                IsExpired = l.ExpiryDate.HasValue && l.ExpiryDate.Value < today, ReceiptKey = first.ReceiptId ?? first.Id,
                            };
                        }).ToList()
                        : new List<InventoryLotDto>(),
                };
            }).ToList();
    }
}

/// <summary>
/// The farm's suppliers (DEC-246, DEC-247): one record per supplier, whatever capitals or spaces a receipt was typed with,
/// so "agri  supply" is the farm's "Agri Supply".
/// </summary>
public static class StockSuppliers
{
    private static readonly Regex Spaces = new(@"\s+", RegexOptions.Compiled);

    public static string Tidy(string name) => Spaces.Replace(name ?? string.Empty, " ").Trim();

    public static string Key(string name) => Tidy(name).ToUpperInvariant();

    /// <summary>
    /// The supplier for a receipt: the one chosen by id, else the one whose name matches the typed name, else a new
    /// supplier with that name. Null when neither is given.
    /// </summary>
    public static async Task<StockSupplier> ResolveAsync(IRepository<StockSupplier, Guid> suppliers, Abp.Domain.Uow.IActiveUnitOfWork uow, Guid? id, string name)
    {
        if (id.HasValue && id.Value != Guid.Empty)
        {
            return await suppliers.FirstOrDefaultAsync(s => s.Id == id.Value)
                   ?? throw new UserFriendlyException("This supplier was not found. Choose another from the list.");
        }

        var tidy = Tidy(name);
        if (tidy.Length == 0)
        {
            return null;
        }

        var key = Key(tidy);
        var found = (await suppliers.GetAll().ToListAsync()).FirstOrDefault(s => Key(s.Name) == key);
        if (found != null)
        {
            return found;
        }

        // Saved now: the receipt's other lines look it up by id, and a query does not see unsaved rows.
        var added = new StockSupplier { Id = Guid.NewGuid(), Name = tidy };
        await suppliers.InsertAsync(added);
        await uow.SaveChangesAsync();
        return added;
    }

    /// <summary>
    /// Receipts typed before the Suppliers tab (DEC-247) get their supplier: one per name, ignoring case and spacing, spelled
    /// the way the farm used most. Runs when Receipts or Suppliers is opened.
    /// </summary>
    public static async Task LinkReceiptsAsync(IRepository<InventoryLot, Guid> lots, IRepository<StockSupplier, Guid> suppliers, Abp.Domain.Uow.IActiveUnitOfWork uow)
    {
        var loose = await lots.GetAll().Where(l => l.SupplierId == null && l.Supplier != null && l.Supplier != "").ToListAsync();
        if (loose.Count == 0)
        {
            return;
        }

        var known = await suppliers.GetAll().ToListAsync();
        foreach (var group in loose.GroupBy(l => Key(l.Supplier)).Where(g => g.Key.Length > 0))
        {
            var supplier = known.FirstOrDefault(s => Key(s.Name) == group.Key);
            if (supplier == null)
            {
                var name = group.GroupBy(l => Tidy(l.Supplier)).OrderByDescending(g => g.Count()).ThenBy(g => g.Key, StringComparer.Ordinal).First().Key;
                supplier = new StockSupplier { Id = Guid.NewGuid(), Name = name };
                await suppliers.InsertAsync(supplier);
                known.Add(supplier);
            }

            foreach (var lot in group)
            {
                lot.SupplierId = supplier.Id;
                lot.Supplier = supplier.Name;
            }
        }

        await uow.SaveChangesAsync();
    }
}
