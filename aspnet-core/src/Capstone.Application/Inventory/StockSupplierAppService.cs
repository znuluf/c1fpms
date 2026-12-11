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

public class StockSupplierDto
{
    public Guid Id { get; set; }

    [Required, StringLength(StockSupplier.MaxNameLength)]
    public string Name { get; set; }

    [StringLength(StockSupplier.MaxShortLength)]
    public string ContactPerson { get; set; }

    [StringLength(50), Capstone.Validation.PhilippinePhone]
    public string Phone { get; set; }

    [StringLength(StockSupplier.MaxAddressLength)]
    public string Address { get; set; }

    [StringLength(StockSupplier.MaxNotesLength)]
    public string Notes { get; set; }

    public bool IsActive { get; set; } = true;

    // Read only: from the supplier's receipts.
    public int ReceiptCount { get; set; }
    public int FeedReceiptCount { get; set; }
    public int PondStockReceiptCount { get; set; }

    /// <summary>The amount on all its receipts, lines without a cost left out (see HasMissingCost).</summary>
    public decimal Total { get; set; }

    /// <summary>The amount on its receipts dated this calendar year.</summary>
    public decimal TotalThisYear { get; set; }

    public bool HasMissingCost { get; set; }
    public DateOnly? LastReceivedDate { get; set; }
}

public class StockSupplierDetailDto : StockSupplierDto
{
    /// <summary>Its receipts, newest first.</summary>
    public List<StockReceiptDto> Receipts { get; set; } = new();
}

/// <summary>
/// The farm's feed and pond stock suppliers (DEC-247): Inventory's Suppliers tab, a page per supplier with its receipts, and
/// the list the receipt forms pick from.
/// </summary>
[AbpAuthorize(PermissionNames.Inventory)]
public class StockSupplierAppService : CapstoneAppServiceBase
{
    private readonly IRepository<StockSupplier, Guid> _suppliers;
    private readonly IRepository<InventoryLot, Guid> _lots;
    private readonly StockReceiptAppService _receipts;

    public StockSupplierAppService(IRepository<StockSupplier, Guid> suppliers, IRepository<InventoryLot, Guid> lots, StockReceiptAppService receipts)
    {
        _suppliers = suppliers;
        _lots = lots;
        _receipts = receipts;
    }

    /// <summary>Every supplier with its receipt count and totals, by name.</summary>
    public virtual async Task<List<StockSupplierDto>> GetAll()
    {
        var receipts = await _receipts.GetAll(); // links older receipts to their supplier first
        var year = (await Farm.GetTodayAsync()).Year;
        var list = await _suppliers.GetAll().AsNoTracking().OrderBy(s => s.Name).ToListAsync();
        return list.Select(s => Fill(new StockSupplierDto(), s, receipts.Where(r => r.SupplierId == s.Id).ToList(), year)).ToList();
    }

    public virtual async Task<StockSupplierDetailDto> Get(Guid id)
    {
        var receipts = await _receipts.GetAll();
        var s = await _suppliers.FirstOrDefaultAsync(x => x.Id == id)
                ?? throw new UserFriendlyException("This supplier was not found. Open Suppliers to see the rest.");
        var own = receipts.Where(r => r.SupplierId == s.Id).ToList();
        var dto = Fill(new StockSupplierDetailDto(), s, own, (await Farm.GetTodayAsync()).Year);
        dto.Receipts = own;
        return dto;
    }

    /// <summary>The suppliers a receipt can name, by name; inactive ones are flagged so the form can leave them out.</summary>
    public virtual async Task<List<LookupDto>> GetLookup()
    {
        await StockSuppliers.LinkReceiptsAsync(_lots, _suppliers, CurrentUnitOfWork);
        return await _suppliers.GetAll().AsNoTracking().OrderBy(s => s.Name)
            .Select(s => new LookupDto { Id = s.Id, Name = s.Name, IsActive = s.IsActive }).ToListAsync();
    }

    /// <summary>Adds or edits a supplier. A new name is shown on its receipts too.</summary>
    [AbpAuthorize(PermissionNames.Inventory_Manage)]
    public virtual async Task<Guid> Save(StockSupplierDto input)
    {
        var name = StockSuppliers.Tidy(input.Name);
        if (name.Length == 0)
        {
            throw new UserFriendlyException("Enter the supplier's name.");
        }

        var key = StockSuppliers.Key(name);
        var clash = (await _suppliers.GetAll().Where(s => s.Id != input.Id).ToListAsync()).FirstOrDefault(s => StockSuppliers.Key(s.Name) == key);
        if (clash != null)
        {
            throw new UserFriendlyException(clash.IsActive
                ? $"The supplier '{clash.Name}' already exists."
                : $"The supplier '{clash.Name}' already exists but is inactive. Open it and make it active instead of adding it again.");
        }

        var s = input.Id == Guid.Empty
            ? new StockSupplier { Id = Guid.NewGuid() }
            : await _suppliers.FirstOrDefaultAsync(x => x.Id == input.Id) ?? throw new UserFriendlyException("This supplier was not found.");
        var renamed = input.Id != Guid.Empty && s.Name != name;
        s.Name = name;
        s.ContactPerson = Blank(input.ContactPerson);
        s.Phone = Blank(input.Phone);
        s.Address = Blank(input.Address);
        s.Notes = Blank(input.Notes);
        s.IsActive = input.IsActive;
        if (input.Id == Guid.Empty)
        {
            await _suppliers.InsertAsync(s);
        }

        if (renamed)
        {
            foreach (var lot in await _lots.GetAll().Where(l => l.SupplierId == s.Id).ToListAsync())
            {
                lot.Supplier = name;
            }
        }

        await CurrentUnitOfWork.SaveChangesAsync();
        return s.Id;
    }

    /// <summary>An inactive supplier keeps its receipts and page but is not offered on a new receipt.</summary>
    [AbpAuthorize(PermissionNames.Inventory_Manage)]
    public virtual async Task SetActive(SetActiveInput input)
    {
        var s = await _suppliers.FirstOrDefaultAsync(x => x.Id == input.Id) ?? throw new UserFriendlyException("This supplier was not found.");
        s.IsActive = input.IsActive;
    }

    private static T Fill<T>(T dto, StockSupplier s, List<StockReceiptDto> receipts, int year) where T : StockSupplierDto
    {
        dto.Id = s.Id;
        dto.Name = s.Name;
        dto.ContactPerson = s.ContactPerson;
        dto.Phone = s.Phone;
        dto.Address = s.Address;
        dto.Notes = s.Notes;
        dto.IsActive = s.IsActive;
        dto.ReceiptCount = receipts.Count;
        dto.FeedReceiptCount = receipts.Count(r => r.Category == InventoryCategory.Feed);
        dto.PondStockReceiptCount = receipts.Count(r => r.Category == InventoryCategory.PondStock);
        dto.Total = receipts.Sum(r => r.Total);
        dto.TotalThisYear = receipts.Where(r => r.ReceivedDate.Year == year).Sum(r => r.Total);
        dto.HasMissingCost = receipts.Any(r => r.HasMissingCost);
        dto.LastReceivedDate = receipts.Count == 0 ? null : receipts.Max(r => r.ReceivedDate);
        return dto;
    }

    private static string Blank(string value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
