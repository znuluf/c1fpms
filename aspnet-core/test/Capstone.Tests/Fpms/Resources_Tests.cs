using Abp.Runtime.Validation;
using Abp.UI;
using Capstone.Documents;
using Capstone.Domain;
using Capstone.Resources;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using System;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>Step B: hatchery short codes and certificate history (conversion 11), customer types and privacy notice (conversion 12).</summary>
public class Resources_Tests : FpmsTestBase
{
    private static DateOnly FarmToday() => FarmClock.Today(FarmClock.Resolve(FarmClock.DefaultTimeZone));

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
    public async Task An_accreditation_has_its_own_page_with_its_history_stockings_and_papers()
    {
        // DEC-239: one accreditation number's page shows its dates and note, the hatchery's other numbers, the ponds stocked
        // under it, and the certificate itself as a photo or PDF.
        var service = Resolve<HatcheryAppService>();
        var id = await service.Save(new HatcheryDto
        {
            Name = "Glan Bay Hatchery", ShortCode = "GBH", Address = "Glan, Sarangani", Phone = "0917 000 1210", Email = "office@glanbay.example.com",
            BfarAccreditationNo = "HA-R12-TEST-0001", AccreditationExpiry = FarmToday().AddYears(1),
        });
        (await service.Get(id)).Email.ShouldBe("office@glanbay.example.com");
        var first = (await service.Get(id)).Certificates.Single();

        await service.UpdateCertificate(new HatcheryCertificateDto
        {
            Id = first.Id, HatcheryId = id, CertificateType = CertificateType.BfarAccreditation, CertificateNo = first.CertificateNo,
            IssueDate = FarmToday().AddYears(-2), ExpiryDate = FarmToday().AddYears(1), Notes = "Copy in the office binder",
        });
        await service.AddCertificate(new HatcheryCertificateDto
        {
            HatcheryId = id, CertificateType = CertificateType.BfarAccreditation, CertificateNo = "HA-R12-TEST-0002",
            IssueDate = FarmToday(), ExpiryDate = FarmToday().AddYears(3),
        });

        var tenantId = GetTenantId(PilotFarm);
        var batchCode = UsingDbContext(null, c =>
        {
            var batch = c.PondBatches.IgnoreQueryFilters().First(b => b.TenantId == tenantId && b.StockingDate != null);
            batch.HatcheryAccreditationId = first.Id;
            c.SaveChanges();
            return batch.BatchCode;
        });

        var page = await service.GetCertificate(first.Id);
        page.HatcheryName.ShouldBe("Glan Bay Hatchery");
        page.Certificate.IssueDate.ShouldBe(FarmToday().AddYears(-2));
        page.Certificate.Notes.ShouldBe("Copy in the office binder");
        page.Certificate.IsCurrent.ShouldBeFalse();
        page.History.Select(h => h.CertificateNo).ShouldBe(new[] { "HA-R12-TEST-0002", "HA-R12-TEST-0001" });
        page.Stockings.Single().BatchCode.ShouldBe(batchCode);

        // The dates must make sense.
        await Should.ThrowAsync<UserFriendlyException>(() => service.UpdateCertificate(new HatcheryCertificateDto
        {
            Id = first.Id, HatcheryId = id, CertificateType = CertificateType.BfarAccreditation, CertificateNo = first.CertificateNo,
            IssueDate = FarmToday().AddYears(-1), ExpiryDate = FarmToday().AddYears(-2),
        }));

        // The certificate itself can be kept with the number.
        var documents = Resolve<DocumentAppService>();
        await documents.Upload(new UploadDocumentInput
        {
            OwnerType = DocumentOwnerType.HatcheryCertificate, OwnerId = first.Id, Kind = DocumentKind.BfarAccreditation, FileName = "bfar.pdf",
            Base64 = Convert.ToBase64String(System.Text.Encoding.ASCII.GetBytes("%PDF-1.4\n%test\n")),
        });
        (await documents.GetAll(new GetDocumentsInput { OwnerType = DocumentOwnerType.HatcheryCertificate, OwnerId = first.Id })).Count.ShouldBe(1);
    }

    [Fact]
    public async Task A_hatchery_email_must_be_an_email_address()
    {
        await Should.ThrowAsync<AbpValidationException>(() => Resolve<HatcheryAppService>().Save(new HatcheryDto
        {
            Name = "Glan Bay Hatchery", ShortCode = "GBH", Address = "Glan, Sarangani", Phone = "0917 000 1210", Email = "not an email",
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
