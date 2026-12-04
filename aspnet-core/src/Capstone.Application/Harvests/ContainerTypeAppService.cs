using Capstone.Domain;
using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Harvests;

public class ContainerTypeDto
{
    public Guid Id { get; set; }

    [Required, StringLength(ContainerType.MaxNameLength)]
    public string Name { get; set; }

    [Range(0.001, 10000, ErrorMessage = "The usual kg must be greater than zero.")]
    public decimal? NominalKg { get; set; }

    [Range(0.001, 1000, ErrorMessage = "The empty weight must be greater than zero; leave it empty when the shrimp are weighed without the crate.")]
    public decimal? TareKg { get; set; }

    public int SortOrder { get; set; }
    public bool IsDefault { get; set; }
    public bool IsActive { get; set; } = true;

    /// <summary>Crate, Box or another kind from the farm's list (DEC-181).</summary>
    [StringLength(ContainerType.MaxKindLength)]
    public string Kind { get; set; } = ContainerType.DefaultKind;

    /// <summary>The customer whose container it is; empty for the farm's own (DEC-181).</summary>
    public Guid? BuyerId { get; set; }

    /// <summary>Read only: the customer's name.</summary>
    public string BuyerName { get; set; }
}

public class SaveContainerKindsInput
{
    public List<string> Kinds { get; set; } = new();
}

/// <summary>
/// The farm's harvest containers for the crate tally (DEC-80, DEC-181): each has a kind (Crate, Box or the farm's own) and,
/// when it is a customer's, that customer. Everyone with harvest access reads them; Owners edit them. Removing keeps
/// them for tallies already saved, which keep the container's name and empty weight.
/// </summary>
[AbpAuthorize(PermissionNames.Harvests)]
public class ContainerTypeAppService : CapstoneAppServiceBase
{
    private readonly IRepository<ContainerType, Guid> _types;
    private readonly IRepository<Resources.Buyer, Guid> _buyers;
    private readonly IRepository<Farms.FarmSettings, int> _settings;

    public ContainerTypeAppService(IRepository<ContainerType, Guid> types, IRepository<Resources.Buyer, Guid> buyers, IRepository<Farms.FarmSettings, int> settings)
    {
        _types = types;
        _buyers = buyers;
        _settings = settings;
    }

    /// <summary>The kinds of container the farm uses (DEC-181); Crate and Box until the farm changes them.</summary>
    public virtual async Task<List<string>> GetKinds()
    {
        var settings = await _settings.FirstOrDefaultAsync(x => x.Id == Farm.TenantId);
        return ReadKinds(settings?.ContainerKindsJson);
    }

    /// <summary>Replaces the farm's container kinds. Containers keep their kind even when it leaves the list.</summary>
    [AbpAuthorize(PermissionNames.Harvests_EditAny)]
    public virtual async Task<List<string>> SaveKinds(SaveContainerKindsInput input)
    {
        var kinds = new List<string>();
        foreach (var raw in input?.Kinds ?? new List<string>())
        {
            var name = (raw ?? string.Empty).Trim();
            if (name.Length == 0 || kinds.Any(k => string.Equals(k, name, StringComparison.OrdinalIgnoreCase)))
            {
                continue;
            }
            if (name.Length > ContainerType.MaxKindLength)
            {
                throw new UserFriendlyException($"'{name}' is too long. Use {ContainerType.MaxKindLength} characters or fewer.");
            }
            kinds.Add(name);
        }
        if (kinds.Count == 0)
        {
            throw new UserFriendlyException("Keep at least one kind of container, such as Crate.");
        }
        if (kinds.Count > 20)
        {
            throw new UserFriendlyException("Up to 20 kinds of container.");
        }

        var settings = await _settings.FirstOrDefaultAsync(x => x.Id == Farm.TenantId)
            ?? throw new UserFriendlyException("Save the farm settings once before changing container kinds.");
        settings.ContainerKindsJson = System.Text.Json.JsonSerializer.Serialize(kinds);
        await CurrentUnitOfWork.SaveChangesAsync();
        return kinds;
    }

    private static List<string> ReadKinds(string json)
    {
        try
        {
            var list = System.Text.Json.JsonSerializer.Deserialize<List<string>>(string.IsNullOrWhiteSpace(json) ? Farms.FarmSettings.DefaultContainerKindsJson : json);
            return list is { Count: > 0 } ? list : new List<string> { ContainerType.DefaultKind };
        }
        catch (System.Text.Json.JsonException)
        {
            return new List<string> { ContainerType.DefaultKind, "Box" };
        }
    }

    /// <summary>Active first, then by order and name. The harvest form shows only the active ones.</summary>
    public virtual async Task<List<ContainerTypeDto>> GetAll()
    {
        var list = await _types.GetAll().AsNoTracking()
            .OrderByDescending(t => t.IsActive).ThenBy(t => t.SortOrder).ThenBy(t => t.Name).ToListAsync();
        var buyerIds = list.Where(t => t.BuyerId.HasValue).Select(t => t.BuyerId.Value).Distinct().ToList();
        var names = buyerIds.Count == 0
            ? new Dictionary<Guid, string>()
            : await _buyers.GetAll().AsNoTracking().Where(b => buyerIds.Contains(b.Id)).ToDictionaryAsync(b => b.Id, b => b.Name);
        return list.Select(t => new ContainerTypeDto
        {
            Id = t.Id, Name = t.Name, NominalKg = t.NominalKg, TareKg = t.TareKg, SortOrder = t.SortOrder, IsDefault = t.IsDefault, IsActive = t.IsActive,
            Kind = string.IsNullOrWhiteSpace(t.Kind) ? ContainerType.DefaultKind : t.Kind,
            BuyerId = t.BuyerId, BuyerName = t.BuyerId.HasValue && names.TryGetValue(t.BuyerId.Value, out var n) ? n : null,
        }).ToList();
    }

    /// <summary>Creates (empty Id) or updates a container type. Making one the default clears the others.</summary>
    [AbpAuthorize(PermissionNames.Harvests_EditAny)]
    public virtual async Task<Guid> Save(ContainerTypeDto input)
    {
        var name = NameText.Tidy(input.Name);
        var clash = await _types.GetAll().Where(t => t.Name == name && t.Id != input.Id).Select(t => (bool?)t.IsActive).FirstOrDefaultAsync();
        if (clash.HasValue)
        {
            throw new UserFriendlyException(NameText.Taken("The container", name, !clash.Value));
        }

        if (input.IsDefault && !input.IsActive)
        {
            throw new UserFriendlyException("A removed container cannot be the default.");
        }

        if (input.BuyerId.HasValue && !await _buyers.GetAll().AnyAsync(b => b.Id == input.BuyerId.Value))
        {
            throw new UserFriendlyException("Choose a customer from the list, or leave it as the farm's own.");
        }

        if (input.NominalKg.HasValue && input.TareKg.HasValue && input.TareKg.Value >= input.NominalKg.Value)
        {
            throw new UserFriendlyException("The empty weight must be less than the usual kg of shrimp.");
        }

        var isNew = input.Id == Guid.Empty;
        var type = isNew ? new ContainerType() : await _types.GetAsync(input.Id);
        type.Name = name;
        type.NominalKg = input.NominalKg;
        type.TareKg = input.TareKg;
        type.SortOrder = input.SortOrder > 0 || !isNew ? input.SortOrder : (await _types.GetAll().MaxAsync(t => (int?)t.SortOrder) ?? 0) + 1;
        type.IsActive = input.IsActive;
        type.IsDefault = input.IsDefault;
        type.Kind = string.IsNullOrWhiteSpace(input.Kind) ? ContainerType.DefaultKind : input.Kind.Trim();
        type.BuyerId = input.BuyerId;

        if (input.IsDefault)
        {
            foreach (var other in await _types.GetAll().Where(t => t.IsDefault && t.Id != input.Id).ToListAsync())
            {
                other.IsDefault = false;
            }
        }

        return isNew ? await _types.InsertAndGetIdAsync(type) : type.Id;
    }
}
