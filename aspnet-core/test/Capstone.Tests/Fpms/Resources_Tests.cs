using Abp.Runtime.Validation;
using Abp.UI;
using Capstone.Documents;
using Capstone.Resources;
using Shouldly;
using System;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>Step B: hatchery short codes and certificate history (conversion 11), customer types and privacy notice (conversion 12).</summary>
public class Resources_Tests : FpmsTestBase
{
    [Theory]
    [InlineData("Sarangani Hatchery Inc", "SHI")]
    [InlineData("Sarangani Bay Hatchery (test)", "SBHT")]
    [InlineData("Ilocos", "IL")]
    [InlineData("A", "AX")]
    public void Hatchery_short_code_is_suggested_from_the_initials(string name, string expected)
    {
        HatcheryNaming.SuggestShortCode(name).ShouldBe(expected);
    }

    [Fact]
    public void Current_certificate_is_the_latest_unexpired_one()
    {
        var today = new DateOnly(2026, 10, 22);
        var old = new HatcheryCertificate { Id = Guid.NewGuid(), CertificateNo = "OLD", ExpiryDate = new DateOnly(2026, 3, 31) };
        var renewed = new HatcheryCertificate { Id = Guid.NewGuid(), CertificateNo = "NEW", ExpiryDate = new DateOnly(2027, 3, 31) };
        var other = new HatcheryCertificate { Id = Guid.NewGuid(), CertificateNo = "X", CertificateType = CertificateType.Other, ExpiryDate = new DateOnly(2030, 1, 1) };
        HatcheryCertificate.CurrentHealthCertificate(new[] { old, renewed, other }, today).CertificateNo.ShouldBe("NEW");
        HatcheryCertificate.CurrentHealthCertificate(new[] { old }, today).CertificateNo.ShouldBe("OLD"); // expired is still reported
        HatcheryCertificate.CurrentHealthCertificate(new[] { other }, today).ShouldBeNull();
    }

    [Fact]
    public async Task New_hatchery_gets_a_short_code_and_duplicates_are_rejected()
    {
        var service = Resolve<HatcheryAppService>();
        var id = await service.Save(new HatcheryDto { Name = "Sarangani Hatchery Inc", ShortCode = "shi", Address = "Glan, Sarangani", Phone = "0917 000 0001" });
        (await service.Get(id)).ShortCode.ShouldBe("SHI");
        await Should.ThrowAsync<UserFriendlyException>(() => service.Save(new HatcheryDto { Name = "Another", ShortCode = "SHI", Address = "x", Phone = "0917 000 0002" }));
        await Should.ThrowAsync<UserFriendlyException>(() => service.Save(new HatcheryDto { Name = "Bad code", ShortCode = "S1", Address = "x", Phone = "0917 000 0002" }));
    }

    [Fact]
    public async Task Hatchery_needs_short_code_address_and_phone()
    {
        var service = Resolve<HatcheryAppService>();
        // The DTO marks these [Required], so ABP rejects a missing one before Save runs (a validation error naming the field).
        await Should.ThrowAsync<AbpValidationException>(() => service.Save(new HatcheryDto { Name = "No code", Address = "x", Phone = "0917 000 0002" }));
        await Should.ThrowAsync<AbpValidationException>(() => service.Save(new HatcheryDto { Name = "No address", ShortCode = "NAD", Phone = "0917 000 0002" }));
        await Should.ThrowAsync<AbpValidationException>(() => service.Save(new HatcheryDto { Name = "No phone", ShortCode = "NPH", Address = "x" }));
        // The BFAR accreditation number is optional, whatever the status.
        var id = await service.Save(new HatcheryDto { Name = "No BFAR number", ShortCode = "NBN", Address = "x", Phone = "0917 000 0002", AccreditationStatus = AccreditationStatus.Accredited });
        (await service.Get(id)).ShortCode.ShouldBe("NBN");
    }

    [Fact]
    public async Task Short_code_is_fixed_once_a_cycle_uses_the_hatchery()
    {
        var service = Resolve<HatcheryAppService>();
        var seeded = (await service.GetAll()).Single(h => h.ShortCode == "SBH");
        seeded.ShortCode = "ZZZ";
        await Should.ThrowAsync<UserFriendlyException>(() => service.Save(seeded));
    }

    [Fact]
    public async Task Renewal_adds_a_certificate_and_keeps_the_old_one()
    {
        var service = Resolve<HatcheryAppService>();
        var hatchery = (await service.GetAll()).Single(h => h.ShortCode == "SBH");

        await service.AddCertificate(new HatcheryCertificateDto
        {
            HatcheryId = hatchery.Id, CertificateNo = "HC-2026-099", ExpiryDate = new DateOnly(2027, 8, 31),
        });
        var detail = await service.Get(hatchery.Id);
        detail.Certificates.Count.ShouldBe(2);
        detail.Certificates.Single(c => c.IsCurrent).CertificateNo.ShouldBe("HC-2026-099");
    }

    [Fact]
    public async Task Bfar_accreditation_renewal_appends_a_number_and_keeps_the_old_one()
    {
        // DEC-161: the number typed on a new hatchery starts its history; a renewal appends the next number.
        var service = Resolve<HatcheryAppService>();
        var id = await service.Save(new HatcheryDto
        {
            Name = "Gensan Shrimp Hatchery", ShortCode = "GSH", Address = "Tinoto, Maasim, Sarangani", Phone = "0917 000 0003",
            BfarAccreditationNo = "HA01-R12Sar-02092013-RNW101722", AccreditationExpiry = new DateOnly(2025, 10, 17),
        });
        var expired = await service.Get(id);
        expired.HasAccreditationHistory.ShouldBeTrue();
        expired.AccreditationStatus.ShouldBe(AccreditationStatus.NotAccredited); // expired before the farm's today

        await service.AddCertificate(new HatcheryCertificateDto
        {
            HatcheryId = id, CertificateType = CertificateType.BfarAccreditation, CertificateNo = "HA01-R12Sar-02092013-RNW101725", ExpiryDate = new DateOnly(2099, 10, 17),
        });
        var renewed = await service.Get(id);
        renewed.BfarAccreditationNo.ShouldBe("HA01-R12Sar-02092013-RNW101725");
        renewed.AccreditationStatus.ShouldBe(AccreditationStatus.Accredited);
        renewed.Certificates.Count(c => c.CertificateType == CertificateType.BfarAccreditation).ShouldBe(2);
        (await service.GetAll()).Single(h => h.Id == id).BfarAccreditationNo.ShouldBe("HA01-R12Sar-02092013-RNW101725");

        // The same number twice is refused; editing the hatchery does not change the number outside the history.
        await Should.ThrowAsync<UserFriendlyException>(() => service.AddCertificate(new HatcheryCertificateDto
        {
            HatcheryId = id, CertificateType = CertificateType.BfarAccreditation, CertificateNo = "HA01-R12Sar-02092013-RNW101725",
        }));
        renewed.BfarAccreditationNo = "TYPED-OVER";
        await service.Save(renewed);
        (await service.Get(id)).BfarAccreditationNo.ShouldBe("HA01-R12Sar-02092013-RNW101725");
    }

    [Fact]
    public async Task An_accreditation_typo_is_corrected_in_place_never_removed()
    {
        // DEC-238: a number in the history is corrected, not removed; the hatchery shows the corrected number.
        var service = Resolve<HatcheryAppService>();
        var id = await service.Save(new HatcheryDto
        {
            Name = "Tinoto Fry Hatchery", ShortCode = "TFH", Address = "Tinoto, Maasim, Sarangani", Phone = "0917 000 0004",
            BfarAccreditationNo = "HA01-R12Sar-0209201-RNW101725", AccreditationExpiry = new DateOnly(2099, 10, 17),
        });
        var typo = (await service.Get(id)).Certificates.Single(c => c.CertificateType == CertificateType.BfarAccreditation);

        await service.UpdateCertificate(new HatcheryCertificateDto
        {
            Id = typo.Id, HatcheryId = id, CertificateType = CertificateType.BfarAccreditation,
            CertificateNo = " HA01-R12Sar-02092013-RNW101725 ", ExpiryDate = new DateOnly(2099, 10, 18),
        });

        var fixedUp = await service.Get(id);
        fixedUp.Certificates.Count(c => c.CertificateType == CertificateType.BfarAccreditation).ShouldBe(1);
        fixedUp.BfarAccreditationNo.ShouldBe("HA01-R12Sar-02092013-RNW101725");
        fixedUp.AccreditationExpiry.ShouldBe(new DateOnly(2099, 10, 18));
        typeof(HatcheryAppService).GetMethod("DeleteCertificate").ShouldBeNull();

        // A correction cannot make two rows of the history carry the same number.
        await service.AddCertificate(new HatcheryCertificateDto
        {
            HatcheryId = id, CertificateType = CertificateType.BfarAccreditation, CertificateNo = "HA01-R12Sar-02092013-RNW101728", ExpiryDate = new DateOnly(2100, 10, 17),
        });
        await Should.ThrowAsync<UserFriendlyException>(() => service.UpdateCertificate(new HatcheryCertificateDto
        {
            Id = typo.Id, HatcheryId = id, CertificateType = CertificateType.BfarAccreditation, CertificateNo = "HA01-R12Sar-02092013-RNW101728",
        }));
    }

    [Fact]
    public async Task Documents_are_kept_with_a_hatchery_and_only_photos_or_pdfs_are_accepted()
    {
        // DEC-162: any paper (here a BFAR certificate) can be kept with a hatchery as a photo or a PDF.
        var hatchery = (await Resolve<HatcheryAppService>().GetAll()).Single(h => h.ShortCode == "SBH");
        var documents = Resolve<DocumentAppService>();
        var pdf = Convert.ToBase64String(System.Text.Encoding.ASCII.GetBytes("%PDF-1.4\n%test\n"));
        var saved = await documents.Upload(new UploadDocumentInput
        {
            OwnerType = DocumentOwnerType.Hatchery, OwnerId = hatchery.Id, Kind = DocumentKind.BfarAccreditation, Title = "Renewal 2025", FileName = "bfar.pdf", Base64 = pdf,
        });
        saved.ContentType.ShouldBe("application/pdf");

        var list = await documents.GetAll(new GetDocumentsInput { OwnerType = DocumentOwnerType.Hatchery, OwnerId = hatchery.Id });
        list.Single().Title.ShouldBe("Renewal 2025");
        (await documents.Get(new Abp.Application.Services.Dto.EntityDto<Guid>(saved.Id))).Base64.ShouldBe(pdf);

        // A text file renamed .pdf is refused.
        await Should.ThrowAsync<UserFriendlyException>(() => documents.Upload(new UploadDocumentInput
        {
            OwnerType = DocumentOwnerType.Hatchery, OwnerId = hatchery.Id, FileName = "notes.pdf", Base64 = Convert.ToBase64String(System.Text.Encoding.ASCII.GetBytes("hello")),
        }));

        await documents.Delete(new Abp.Application.Services.Dto.EntityDto<Guid>(saved.Id));
        (await documents.GetAll(new GetDocumentsInput { OwnerType = DocumentOwnerType.Hatchery, OwnerId = hatchery.Id })).ShouldBeEmpty();
    }

    [Fact]
    public async Task Individual_customer_needs_the_privacy_notice_and_has_no_contact_person()
    {
        var service = Resolve<CustomerAppService>();
        await Should.ThrowAsync<UserFriendlyException>(() => service.Save(new CustomerDto { CustomerType = CustomerType.Individual, Name = "Juan Dela Cruz" }));

        var id = await service.Save(new CustomerDto { CustomerType = CustomerType.Individual, Name = "Juan Dela Cruz", ContactPerson = "ignored", PrivacyNoticeAcknowledged = true });
        var customer = await service.Get(id);
        customer.PrivacyNoticeAcknowledgedAtUtc.ShouldNotBeNull();
        customer.ContactPerson.ShouldBeNull();

        var company = (await service.GetAll()).Single(b => b.Name.StartsWith("GenSan"));
        company.CustomerType.ShouldBe(CustomerType.Company);
        company.ContactPerson.ShouldBe("S. Customer");
    }
}
