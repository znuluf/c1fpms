using Abp.Authorization;
using Abp.Runtime.Session;
using Abp.Domain.Repositories;
using Abp.UI;
using Capstone.Authorization;
using Capstone.Authorization.Roles;
using Capstone.Common;
using Capstone.Domain;
using Capstone.Ponds;
using Capstone.Validation;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using Capstone.Production;
using System.Linq;
using System.Threading.Tasks;

namespace Capstone.Farms;

public class FarmProfileDto
{
    /// <summary>The version the page loaded; a save from a stale page is refused (DEC-133).</summary>
    public string RowVersion { get; set; }

    public string FarmCode { get; set; }
    /// <summary>Farm ID, A-LL-FF (area, place, farm number), the same three parts as the harvest lot code; "??" for the farm number until it is given (docs/farm-id-proposal.md).</summary>
    public string FarmId => LotCodeParts != null && !LotCodeParts.EndsWith("??") ? LotCodeParts : null;

    /// <summary>Output only: the signed-in person is the Farm Owner, who alone may change the farm code (DEC-78).</summary>
    public bool CanChangeFarmCode { get; set; }

    /// <summary>Output only: set when the farm code was changed recently and cannot be changed again until then.</summary>
    public DateTime? NextFarmCodeChange { get; set; }

    /// <summary>Output only (DEC-83): the farm's part of every harvest lot code, e.g. "0-24-03", or "0-24-??" before the first.</summary>
    public string LotCodeParts { get; set; }

    /// <summary>Output only (DEC-83): what the parts mean, or what to fix before lot codes can be given.</summary>
    public string LotCodeNote { get; set; }

    /// <summary>Output only (V-10): Farm ID components and whether the Farm Owner can still edit them (locked once any harvest has a lot code).</summary>
    public int? LotAreaCode { get; set; }
    public int? LotPlaceCode { get; set; }
    public int? LotFarmNumber { get; set; }
    public bool HasHarvestLotCode { get; set; }
    public bool CanEditFarmId { get; set; }

    [Required, StringLength(FarmProfile.MaxFarmNameLength)]
    public string FarmName { get; set; }

    [Required, StringLength(FarmProfile.MaxAddressLineLength)]
    public string AddressLine1 { get; set; }

    [StringLength(FarmProfile.MaxAddressLineLength)]
    public string AddressLine2 { get; set; }

    [Required, StringLength(FarmProfile.MaxCityLength)]
    public string CityMunicipality { get; set; }

    [Required, StringLength(FarmProfile.MaxProvinceLength)]
    public string Province { get; set; }

    [StringLength(FarmProfile.MaxPostalCodeLength)]
    public string PostalCode { get; set; }

    [Required, StringLength(FarmProfile.MaxCountryLength)]
    public string Country { get; set; }

    [Range(typeof(decimal), "0.01", "100000", ErrorMessage = "Total area must be between 0.01 and 100,000 hectares.")]
    public decimal? TotalAreaHectares { get; set; }

    [Range(-90, 90)]
    public decimal? Latitude { get; set; }

    [Range(-180, 180)]
    public decimal? Longitude { get; set; }

    [StringLength(100)]
    public string ContactName { get; set; }

    [Required(ErrorMessage = "Enter the farm's contact phone; it is printed on tally sheets and dispatch receipts."), StringLength(50), Capstone.Validation.PhilippinePhone]
    public string ContactPhone { get; set; }

    [OptionalEmailAddress, StringLength(256)]
    public string ContactEmail { get; set; }

    /// <summary>Read only: sum of the areas of the farm's ponds, in hectares (1 ha = 10,000 m²).</summary>
    public decimal PondAreaHectares { get; set; }

    /// <summary>Read only: one-line address.</summary>
    public string FullAddress { get; set; }
}

/// <summary>Farm Profile Management (Ref 2.1). Owners edit; Technicians read.</summary>
[AbpAuthorize(PermissionNames.FarmProfile)]
public class FarmCodeCheckInput
{
    public string Code { get; set; }
}

public class FarmCodeCheckDto
{
    public bool Available { get; set; }

    public string Message { get; set; }
}

public class ChangeFarmCodeInput
{
    [Required, StringLength(FarmCodeChange.MaxCodeLength)]
    public string NewCode { get; set; }
}

public class ChangeFarmCodeResultDto
{
    public string OldCode { get; set; }

    public string FarmCode { get; set; }
}

public class SetFarmIdInput
{
    [Range(0, 1, ErrorMessage = "Area code must be 0 (General Santos City) or 1 (Sarangani).")]
    public int LotAreaCode { get; set; }

    [Range(1, 99, ErrorMessage = "Place code must be between 1 and 99.")]
    public int LotPlaceCode { get; set; }

    [Range(1, 99, ErrorMessage = "Farm number must be between 1 and 99.")]
    public int LotFarmNumber { get; set; }
}

// Signed-in farm people only: without this, anyone who sent a farm id could read its name, address and contacts (DEC-136).
[AbpAuthorize(PermissionNames.FarmProfile)]
public class FarmProfileAppService : CapstoneAppServiceBase
{
    private readonly IRepository<FarmProfile, int> _profiles;
    private readonly IRepository<Pond, Guid> _ponds;
    private readonly IRepository<Capstone.Harvests.Harvest, Guid> _harvests;

    public FarmCodeManager FarmCodes { get; set; }
    public Capstone.Harvests.HarvestLotCoder LotCoder { get; set; }

    public FarmProfileAppService(IRepository<FarmProfile, int> profiles, IRepository<Pond, Guid> ponds, IRepository<Capstone.Harvests.Harvest, Guid> harvests)
    {
        _profiles = profiles;
        _ponds = ponds;
        _harvests = harvests;
    }

    public virtual async Task<FarmProfileDto> Get()
    {
        var p = await Farm.GetProfileAsync();
        var tenant = await GetCurrentTenantAsync();
        var isOwner = await IsFarmOwnerAsync();
        var hasLotCode = await HasHarvestLotCodeAsync(tenant.Id);
        return new FarmProfileDto
        {
            RowVersion = Production.Concurrency.Encode(p?.RowVersion),
            FarmCode = tenant.TenancyName,
            CanChangeFarmCode = isOwner,
            NextFarmCodeChange = await FarmCodes.GetNextChangeAllowedAsync(tenant.Id),
            LotAreaCode = p.LotAreaCode,
            LotPlaceCode = p.LotPlaceCode,
            LotFarmNumber = p.LotFarmNumber,
            HasHarvestLotCode = hasLotCode,
            CanEditFarmId = isOwner && !hasLotCode,
            FarmName = string.IsNullOrWhiteSpace(p.FarmName) ? tenant.Name : p.FarmName,
            AddressLine1 = p.AddressLine1,
            AddressLine2 = p.AddressLine2,
            CityMunicipality = p.CityMunicipality,
            Province = p.Province,
            PostalCode = p.PostalCode,
            Country = string.IsNullOrWhiteSpace(p.Country) ? FarmProfile.DefaultCountry : p.Country,
            TotalAreaHectares = p.TotalAreaHectares,
            Latitude = p.Latitude,
            Longitude = p.Longitude,
            ContactName = p.ContactName,
            ContactPhone = p.ContactPhone,
            ContactEmail = p.ContactEmail,
            PondAreaHectares = await GetPondAreaHectaresAsync(),
            FullAddress = p.FormatAddress(),
        }.WithLotCode(p, hasLotCode);
    }

    /// <summary>
    /// Gives the farm its Farm ID when the Farm Owner opens the profile (docs/farm-id-proposal.md section 4), as long as the
    /// address names a known place; otherwise the number is given with the first harvest lot code, as before. It is its own
    /// call (a POST) so that opening a page with Get never changes data. Calling it again does nothing once the ID is given.
    /// </summary>
    public virtual async Task<string> GiveFarmId()
    {
        if (!await IsFarmOwnerAsync())
        {
            return null;
        }

        var tenant = await GetCurrentTenantAsync();
        var (profile, _) = await LotCoder.EnsureFarmIdentityAsync(tenant.Id);
        if (profile?.LotFarmNumber == null)
        {
            return null;
        }

        try
        {
            await CurrentUnitOfWork.SaveChangesAsync();
        }
        catch (Microsoft.EntityFrameworkCore.DbUpdateException)
        {
            // The number is unique across farms; another farm in the same place took it at the same moment. Nothing was saved.
            throw new Abp.UI.UserFriendlyException("Another farm was given the next Farm ID at the same moment. Open Farm profile again.");
        }

        return $"{profile.LotAreaCode}-{profile.LotPlaceCode:00}-{profile.LotFarmNumber:00}";
    }

    /// <summary>Allows a Farm Owner to set or update the Farm ID (A-LL-FF) before any harvest has been issued a lot code (V-10).</summary>
    [AbpAuthorize(PermissionNames.FarmProfile_Edit)]
    public virtual async Task<string> SetFarmId(SetFarmIdInput input)
    {
        if (!await IsFarmOwnerAsync())
        {
            throw new UserFriendlyException("Only the Farm Owner can edit the Farm ID.");
        }

        var tenantId = Farm.TenantId;
        if (await HasHarvestLotCodeAsync(tenantId))
        {
            throw new UserFriendlyException("The Farm ID is locked because a harvest lot code has already been issued.");
        }

        if (input.LotAreaCode == Capstone.Harvests.LotPlaces.GenSanArea
            && (input.LotPlaceCode < 1 || input.LotPlaceCode > Capstone.Harvests.LotPlaces.GenSanBarangays.Count))
        {
            throw new UserFriendlyException($"For General Santos City (area 0), place code must be between 01 and {Capstone.Harvests.LotPlaces.GenSanBarangays.Count:00}.");
        }

        if (input.LotAreaCode == Capstone.Harvests.LotPlaces.SaranganiArea
            && (input.LotPlaceCode < 1 || input.LotPlaceCode > Capstone.Harvests.LotPlaces.SaranganiMunicipalities.Count))
        {
            throw new UserFriendlyException($"For Sarangani (area 1), place code must be between 01 and {Capstone.Harvests.LotPlaces.SaranganiMunicipalities.Count:00}.");
        }

        using (CurrentUnitOfWork.DisableFilter(Abp.Domain.Uow.AbpDataFilters.MustHaveTenant, Abp.Domain.Uow.AbpDataFilters.MayHaveTenant))
        {
            var taken = await _profiles.GetAll().AnyAsync(p =>
                p.Id != tenantId
                && p.LotAreaCode == input.LotAreaCode
                && p.LotPlaceCode == input.LotPlaceCode
                && p.LotFarmNumber == input.LotFarmNumber);
            if (taken)
            {
                throw new UserFriendlyException($"Farm ID {input.LotAreaCode}-{input.LotPlaceCode:00}-{input.LotFarmNumber:00} is already used by another farm.");
            }
        }

        var profile = await _profiles.FirstOrDefaultAsync(p => p.Id == tenantId) ?? throw new UserFriendlyException("Farm profile not found.");
        profile.LotAreaCode = input.LotAreaCode;
        profile.LotPlaceCode = input.LotPlaceCode;
        profile.LotFarmNumber = input.LotFarmNumber;
        try
        {
            await CurrentUnitOfWork.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            throw new UserFriendlyException($"Farm ID {input.LotAreaCode}-{input.LotPlaceCode:00}-{input.LotFarmNumber:00} is already used by another farm.");
        }

        Farm.Invalidate();
        return $"{profile.LotAreaCode}-{profile.LotPlaceCode:00}-{profile.LotFarmNumber:00}";
    }

    private async Task<bool> HasHarvestLotCodeAsync(int tenantId)
    {
        using (CurrentUnitOfWork.DisableFilter(Abp.Domain.Uow.AbpDataFilters.SoftDelete))
        {
            return await _harvests.GetAll().AnyAsync(h => h.TenantId == tenantId && h.LotCode != null);
        }
    }

    private async Task<bool> IsFarmOwnerAsync()
    {
        return AbpSession.UserId.HasValue && await UserManager.IsInRoleAsync(await GetCurrentUserAsync(), StaticRoleNames.Tenants.FarmOwner);
    }

    /// <summary>Whether the code can be used by this farm, for the live check in the change dialog (DEC-78).</summary>
    [AbpAuthorize(PermissionNames.FarmProfile_Edit)]
    public virtual async Task<FarmCodeCheckDto> GetFarmCodeAvailability(FarmCodeCheckInput input)
    {
        var message = await FarmCodes.CheckAvailabilityAsync(AbpSession.GetTenantId(), input.Code);
        return new FarmCodeCheckDto { Available = message == null, Message = message };
    }

    /// <summary>
    /// Changes the farm code (DEC-78). Farm Owner only. The code is what staff type to sign in, so the old code stays
    /// reserved and, on the sign-in page, points to the new one. People already signed in stay signed in.
    /// </summary>
    [AbpAuthorize(PermissionNames.FarmProfile_Edit)]
    public virtual async Task<ChangeFarmCodeResultDto> ChangeFarmCode(ChangeFarmCodeInput input)
    {
        if (!await IsFarmOwnerAsync())
        {
            throw new UserFriendlyException("Only the Farm Owner can change the farm code.");
        }

        var user = await GetCurrentUserAsync();
        var change = await FarmCodes.ChangeAsync(AbpSession.GetTenantId(), input.NewCode, user.Id, $"{user.Name} {user.Surname}".Trim());
        return new ChangeFarmCodeResultDto { OldCode = change.OldCode, FarmCode = change.NewCode };
    }

    /// <summary>Saves the profile. Returns warnings that do not block saving (pond area larger than the farm area).</summary>
    [AbpAuthorize(PermissionNames.FarmProfile_Edit)]
    public virtual async Task<List<WarningDto>> Update(FarmProfileDto input)
    {
        FarmAddress.Validate(input.PostalCode, input.Country);

        var tenantId = Farm.TenantId;
        var profile = await _profiles.FirstOrDefaultAsync(x => x.Id == tenantId);
        if (profile == null)
        {
            profile = new FarmProfile { Id = tenantId, TenantId = tenantId };
            await _profiles.InsertAsync(profile);
        }
        else
        {
            Production.Concurrency.Check(profile.RowVersion, input.RowVersion);
        }

        profile.FarmName = input.FarmName.Trim();
        profile.AddressLine1 = FarmAddress.Clean(input.AddressLine1);
        profile.AddressLine2 = FarmAddress.Clean(input.AddressLine2);
        profile.CityMunicipality = FarmAddress.Clean(input.CityMunicipality);
        profile.Province = FarmAddress.Clean(input.Province);
        profile.PostalCode = FarmAddress.Clean(input.PostalCode);
        profile.Country = FarmAddress.Clean(input.Country) ?? FarmProfile.DefaultCountry;
        profile.TotalAreaHectares = input.TotalAreaHectares;
        profile.Latitude = input.Latitude;
        profile.Longitude = input.Longitude;
        profile.ContactName = input.ContactName;
        profile.ContactPhone = FarmAddress.Clean(input.ContactPhone);
        profile.ContactEmail = input.ContactEmail;


        // Keep the tenant display name in step with the farm name.
        var tenant = await GetCurrentTenantAsync();
        tenant.Name = profile.FarmName.Length > 128 ? profile.FarmName[..128] : profile.FarmName;
        await TenantManager.UpdateAsync(tenant);

        var warnings = new List<WarningDto>();
        var pondArea = await GetPondAreaHectaresAsync();
        if (profile.TotalAreaHectares.HasValue && pondArea > profile.TotalAreaHectares.Value)
        {
            warnings.Add(new WarningDto
            {
                Kind = "FarmArea",
                Message = $"The ponds add up to {pondArea:0.##} ha, more than the farm's total area of {profile.TotalAreaHectares.Value:0.##} ha. Check the total area or the pond areas.",
            });
        }

        return warnings;
    }

    private async Task<decimal> GetPondAreaHectaresAsync()
    {
        var m2 = await _ponds.GetAll().Where(p => !p.IsArchived).SumAsync(p => (decimal?)p.AreaM2) ?? 0m;
        return Math.Round(m2 / 10000m, 4, MidpointRounding.AwayFromZero);
    }
}

/// <summary>The farm's part of the harvest lot code, for Farm profile (DEC-83, V-10).</summary>
internal static class FarmLotCodeDisplay
{
    public static FarmProfileDto WithLotCode(this FarmProfileDto dto, FarmProfile p, bool hasHarvestLotCode = false)
    {
        if (p.LotFarmNumber.HasValue)
        {
            dto.LotCodeParts = $"{p.LotAreaCode}-{p.LotPlaceCode:00}-{p.LotFarmNumber:00}";
            dto.LotCodeNote = hasHarvestLotCode
                ? $"Locked: every harvest lot code of this farm is year-{dto.LotCodeParts}-pond-harvest, e.g. 26-{dto.LotCodeParts}-07-02. Changing the address later does not change it."
                : $"Every harvest lot code of this farm is year-{dto.LotCodeParts}-pond-harvest, e.g. 26-{dto.LotCodeParts}-07-02. You can edit the Farm ID until the first harvest lot code is issued.";
            return dto;
        }

        var place = Capstone.Harvests.LotPlaces.Resolve(p.Province, p.CityMunicipality, p.AddressLine2, out var problem);
        if (place == null)
        {
            dto.LotCodeNote = problem;
            return dto;
        }

        dto.LotCodeParts = $"{place.Value.Area}-{place.Value.Place:00}-??";
        dto.LotCodeNote = "The farm number (??) is given when the Farm Owner opens this page, or with the first harvest lot code. From then on the area, place and farm number stay fixed.";
        return dto;
    }
}
