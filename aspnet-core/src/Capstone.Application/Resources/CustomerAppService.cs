using Capstone.Domain;
using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Common;
using Capstone.Sales;
using Capstone.Validation;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Resources;

public class CustomerDto
{
    public Guid Id { get; set; }

    public CustomerType CustomerType { get; set; } = CustomerType.Company;

    /// <summary>Full name of the person (Individual) or the company name (Company).</summary>
    [Required, StringLength(Customer.MaxNameLength)]
    public string Name { get; set; }

    [StringLength(Customer.MaxShortLength)]
    public string ContactPerson { get; set; }

    [StringLength(50), Capstone.Validation.PhilippinePhone]
    public string Phone { get; set; }

    /// <summary>Optional (DEC-223).</summary>
    [OptionalEmailAddress, StringLength(Customer.MaxEmailLength)]
    public string Email { get; set; }

    [StringLength(Customer.MaxAddressLength)]
    public string Address { get; set; }

    public bool IsActive { get; set; } = true;

    /// <summary>DEC-267: the farm's Base-[grams] price a new sale for this customer starts with; empty for none.</summary>
    public Guid? DefaultPriceTermsId { get; set; }

    /// <summary>Individual customers: the Owner confirms the customer was told their details are kept for sales records.</summary>
    public bool PrivacyNoticeAcknowledged { get; set; }

    /// <summary>Read only.</summary>
    public DateTime? PrivacyNoticeAcknowledgedAtUtc { get; set; }

    public int SaleCount { get; set; }
    public decimal TotalSales { get; set; }
}

public class CustomerDetailDto : CustomerDto
{
    public List<CustomerSaleDto> Sales { get; set; } = new();
}

public class CustomerSaleDto
{
    public Guid Id { get; set; }
    public DateOnly SaleDate { get; set; }
    public string DispatchReceiptNo { get; set; }
    public decimal TotalKg { get; set; }
    public decimal TotalAmount { get; set; }
    public PaymentStatus PaymentStatus { get; set; }
    public bool IsOverdue { get; set; }

    /// <summary>Amount still to be paid (DEC-216).</summary>
    public decimal Balance { get; set; }
    public DateOnly? DueDate { get; set; }
}

/// <summary>Customer Information Management (Ref 7.2). Owner only.</summary>
[AbpAuthorize(PermissionNames.Customers)]
public class CustomerAppService : CapstoneAppServiceBase
{
    private readonly IRepository<Customer, Guid> _customers;
    private readonly IRepository<Sale, Guid> _sales;

    public CustomerAppService(IRepository<Customer, Guid> customers, IRepository<Sale, Guid> sales)
    {
        _customers = customers;
        _sales = sales;
    }

    public virtual async Task<List<CustomerDto>> GetAll()
    {
        var sales = await _sales.GetAll().AsNoTracking().Include(s => s.Lines).ToListAsync();
        var totals = sales.GroupBy(s => s.CustomerId).Select(g => new { g.Key, N = g.Count(), Total = g.Sum(s => s.Total) }).ToList();
        var list = await _customers.GetAll().AsNoTracking().OrderBy(b => b.Name).ToListAsync();
        return list.Select(b =>
        {
            var t = totals.FirstOrDefault(x => x.Key == b.Id);
            return new CustomerDto
            {
                Id = b.Id, CustomerType = b.CustomerType, Name = b.Name, ContactPerson = b.ContactPerson, Phone = b.Phone, Email = b.Email, Address = b.Address, IsActive = b.IsActive, DefaultPriceTermsId = b.DefaultPriceTermsId, PrivacyNoticeAcknowledgedAtUtc = b.PrivacyNoticeAcknowledgedAtUtc, PrivacyNoticeAcknowledged = b.PrivacyNoticeAcknowledgedAtUtc != null,
                SaleCount = t?.N ?? 0, TotalSales = t?.Total ?? 0,
            };
        }).ToList();
    }

    public virtual async Task<CustomerDetailDto> Get(Guid id)
    {
        var b = await _customers.GetAsync(id);
        var sales = await _sales.GetAll().AsNoTracking().Include(s => s.Lines).Include(s => s.Payments).Where(s => s.CustomerId == id).OrderByDescending(s => s.SaleDate).ToListAsync();
        var today = await Farm.GetTodayAsync();
        return new CustomerDetailDto
        {
            Id = b.Id, CustomerType = b.CustomerType, Name = b.Name, ContactPerson = b.ContactPerson, Phone = b.Phone, Email = b.Email, Address = b.Address, IsActive = b.IsActive, DefaultPriceTermsId = b.DefaultPriceTermsId, PrivacyNoticeAcknowledgedAtUtc = b.PrivacyNoticeAcknowledgedAtUtc, PrivacyNoticeAcknowledged = b.PrivacyNoticeAcknowledgedAtUtc != null,
            SaleCount = sales.Count, TotalSales = sales.Sum(s => s.Total),
            Sales = sales.Select(s => new CustomerSaleDto
            {
                Id = s.Id, SaleDate = s.SaleDate, DispatchReceiptNo = s.DispatchReceiptNo, TotalKg = s.Lines.Sum(l => l.Kg), TotalAmount = s.Total, PaymentStatus = s.Status, IsOverdue = s.IsOverdue(today),
                Balance = Math.Max(0, s.Total - s.Paid), DueDate = s.DueDate,
            }).ToList(),
        };
    }

    public virtual async Task<List<LookupDto>> GetLookup()
    {
        return await _customers.GetAll().AsNoTracking().OrderBy(b => b.Name)
            .Select(b => new LookupDto { Id = b.Id, Name = b.Name, IsActive = b.IsActive }).ToListAsync();
    }

    public virtual async Task<Guid> Save(CustomerDto input)
    {
        var name = NameText.Tidy(input.Name);
        var clash = await _customers.GetAll().Where(b => b.Name == name && b.Id != input.Id).Select(b => (bool?)b.IsActive).FirstOrDefaultAsync();
        if (clash.HasValue)
        {
            throw new UserFriendlyException(NameText.Taken("The customer", name, !clash.Value));
        }

        if (!Enum.IsDefined(input.CustomerType))
        {
            throw new UserFriendlyException("Choose Individual or Company.");
        }

        var b = input.Id == Guid.Empty ? new Customer() : await _customers.GetAsync(input.Id);
        if (input.CustomerType == CustomerType.Individual && !input.PrivacyNoticeAcknowledged && b.PrivacyNoticeAcknowledgedAtUtc == null)
        {
            throw new UserFriendlyException("Confirm that the customer was told their name and contact details are kept for the farm's sales records (Data Privacy Act).");
        }

        b.CustomerType = input.CustomerType;
        b.Name = name;
        b.ContactPerson = input.CustomerType == CustomerType.Company ? input.ContactPerson : null;
        if (input.CustomerType == CustomerType.Individual)
        {
            b.PrivacyNoticeAcknowledgedAtUtc ??= DateTime.UtcNow;
        }
        else
        {
            b.PrivacyNoticeAcknowledgedAtUtc = null;
        }

        b.Phone = string.IsNullOrWhiteSpace(input.Phone) ? null : input.Phone.Trim();
        b.Email = string.IsNullOrWhiteSpace(input.Email) ? null : input.Email.Trim();
        b.Address = input.Address;
        b.IsActive = input.IsActive;
        if (input.DefaultPriceTermsId.HasValue && input.DefaultPriceTermsId != b.DefaultPriceTermsId
            && !(await ActivePriceIdsAsync()).Contains(input.DefaultPriceTermsId.Value))
        {
            throw new UserFriendlyException("That price is not one of the farm's prices any more. Choose another, or none.");
        }

        b.DefaultPriceTermsId = input.DefaultPriceTermsId;
        return input.Id == Guid.Empty ? await _customers.InsertAndGetIdAsync(b) : b.Id;
    }

    /// <summary>The ids of the farm's active Base-[grams] prices (Farm settings, DEC-210).</summary>
    private async Task<HashSet<Guid>> ActivePriceIdsAsync()
    {
        var settings = await Farm.GetSettingsAsync();
        try
        {
            return (System.Text.Json.JsonSerializer.Deserialize<List<Farms.BaseGramsPriceDto>>(settings.BaseGramsPricesJson ?? "[]") ?? new())
                .Where(x => x.IsActive).Select(x => x.Id).ToHashSet();
        }
        catch (System.Text.Json.JsonException)
        {
            return new HashSet<Guid>();
        }
    }

    public virtual async Task SetActive(SetActiveInput input)
    {
        var b = await _customers.GetAsync(input.Id);
        b.IsActive = input.IsActive;
    }
}
