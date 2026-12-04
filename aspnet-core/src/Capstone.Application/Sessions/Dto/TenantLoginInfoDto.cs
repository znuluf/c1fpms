using Abp.Application.Services.Dto;
using Abp.AutoMapper;
using Capstone.MultiTenancy;

namespace Capstone.Sessions.Dto;

[AutoMapFrom(typeof(Tenant))]
public class TenantLoginInfoDto : EntityDto
{
    public string TenancyName { get; set; }

    public string Name { get; set; }

    public string FarmName { get; set; }

    /// <summary>A-LL-FF once the farm has its number (docs/farm-id-proposal.md); null before.</summary>
    public string FarmId { get; set; }

    public string TimeZone { get; set; }

    /// <summary>1 = Month first, 2 = Day first (FarmDateOrder).</summary>
    public int DateOrder { get; set; } = 1;

    public bool Use24HourTime { get; set; }

    /// <summary>1 = kg, 2 = tonnes: the unit harvest weights are entered and shown in (DEC-195).</summary>
    public int HarvestWeightUnit { get; set; } = 1;

}
