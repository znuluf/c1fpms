using Capstone.Alerts;
using Capstone.Authorization.Users;
using Capstone.Compliance;
using Capstone.Domain;
using Capstone.Farms;
using Capstone.Harvests;
using Capstone.Inventory;
using Capstone.Ponds;
using Capstone.Production;
using Capstone.ReferenceData;
using Capstone.MultiTenancy;
using Capstone.Personnel;
using Capstone.Resources;
using Capstone.Sales;
using Microsoft.EntityFrameworkCore;

namespace Capstone.EntityFrameworkCore;

/// <summary>
/// FPMS table mapping (Capstone-Planning.md Section 5): lengths, decimal precision, unique and filtered indexes,
/// restrict delete everywhere (no cascades on production, inventory or financial records).
/// </summary>
public static class FpmsModelConfiguration
{
    private const string NotDeleted = "[IsDeleted] = 0";

    public static void Configure(ModelBuilder b)
    {
        // DEC-75: the template's indexes on the farm code and username are not unique, so only the code checked for
        // duplicates. Farm codes and usernames are now suggested, and two people can save the same suggestion at
        // once, so the database enforces both. No filter on IsDeleted: farms and accounts are never deleted, and
        // a deleted farm's code is never given to another farm (old exports and logs carry it).
        b.Entity<Tenant>(e => e.HasIndex(x => x.TenancyName).IsUnique());
        b.Entity<User>(e => e.HasIndex(x => new { x.TenantId, x.NormalizedUserName }).IsUnique());

        // DEC-78: a retired farm code stays reserved. OldCode is unique across all farms (and never reused), so the
        // sign-in page can point an old code to the farm's current one.
        b.Entity<FarmCodeChange>(e =>
        {
            e.ToTable("FpmsFarmCodeChanges");
            e.Property(x => x.OldCode).IsRequired().HasMaxLength(FarmCodeChange.MaxCodeLength);
            e.Property(x => x.NewCode).IsRequired().HasMaxLength(FarmCodeChange.MaxCodeLength);
            e.Property(x => x.ChangedByName).HasMaxLength(FarmCodeChange.MaxNameLength);
            e.HasIndex(x => x.OldCode).IsUnique();
            e.HasIndex(x => new { x.TenantId, x.ChangedAt });
        });

        b.Entity<FarmProfile>(e =>
        {
            e.ToTable("FpmsFarmProfiles");
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.FarmName).IsRequired().HasMaxLength(FarmProfile.MaxFarmNameLength);
            e.Property(x => x.AddressLine1).HasMaxLength(FarmProfile.MaxAddressLineLength);
            e.Property(x => x.AddressLine2).HasMaxLength(FarmProfile.MaxAddressLineLength);
            // DEC-83: one farm number per place across all farms.
            e.HasIndex(x => new { x.LotAreaCode, x.LotPlaceCode, x.LotFarmNumber }).IsUnique().HasFilter("[LotFarmNumber] IS NOT NULL");
            e.Property(x => x.CityMunicipality).HasMaxLength(FarmProfile.MaxCityLength);
            e.Property(x => x.Province).HasMaxLength(FarmProfile.MaxProvinceLength);
            e.Property(x => x.PostalCode).HasMaxLength(FarmProfile.MaxPostalCodeLength);
            e.Property(x => x.Country).HasMaxLength(FarmProfile.MaxCountryLength).HasDefaultValue(FarmProfile.DefaultCountry);
            e.Property(x => x.TotalAreaHectares).HasPrecision(10, 2);
            e.Property(x => x.Latitude).HasPrecision(9, 6);
            e.Property(x => x.Longitude).HasPrecision(9, 6);
            e.Property(x => x.ContactName).HasMaxLength(100);
            e.Property(x => x.ContactPhone).HasMaxLength(50);
            e.Property(x => x.ContactEmail).HasMaxLength(256);
            e.HasIndex(x => x.TenantId).IsUnique();
        });

        b.Entity<FarmSettings>(e =>
        {
            e.ToTable("FpmsFarmSettings");
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.TimeZone).IsRequired().HasMaxLength(64);
            e.Property(x => x.FeedingTimes).IsRequired().HasMaxLength(FeedingSchedule.MaxTimesLength);
            e.Property(x => x.DefaultHarvestTargetAbwG).HasPrecision(6, 2);
            e.Property(x => x.DefaultMaxCultureDays).HasDefaultValue(90);
            e.Property(x => x.WaterScheduleJson).IsRequired().HasMaxLength(4000).HasDefaultValue("[]");
            e.Property(x => x.HarvestWeightUnit).HasDefaultValue(HarvestWeightUnit.Kg);
            e.Property(x => x.TrayCheckEveryFeeding).HasDefaultValue(false);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_FpmsFarmSettings_DocumentAlertDays", "[DocumentExpiryAlertDays] BETWEEN 1 AND 365");
                t.HasCheckConstraint("CK_FpmsFarmSettings_UnsoldFollowUpDays", "[UnsoldFollowUpDays] BETWEEN 1 AND 60");
                t.HasCheckConstraint("CK_FpmsFarmSettings_HarvestTargetAbw", "[DefaultHarvestTargetAbwG] IS NULL OR [DefaultHarvestTargetAbwG] BETWEEN 0.1 AND 60");
                t.HasCheckConstraint("CK_FpmsFarmSettings_MaxCultureDays", "[DefaultMaxCultureDays] BETWEEN 1 AND 180");
            });
            e.HasIndex(x => x.TenantId).IsUnique();
        });

        b.Entity<DocumentCategory>(e =>
        {
            e.ToTable("FpmsDocumentCategories");
            e.Property(x => x.Name).IsRequired().HasMaxLength(DocumentCategory.MaxNameLength);
            e.HasIndex(x => new { x.TenantId, x.Name }).IsUnique().HasFilter(NotDeleted);
        });

        b.Entity<DocumentPreset>(e =>
        {
            e.ToTable("FpmsDocumentPresets");
            e.Property(x => x.Name).IsRequired().HasMaxLength(DocumentPreset.MaxNameLength);
            e.Property(x => x.DefaultIssuingAgency).HasMaxLength(DocumentPreset.MaxAgencyLength);
            e.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.CategoryId, x.Name }).IsUnique().HasFilter(NotDeleted);
        });

        b.Entity<ComplianceDocument>(e =>
        {
            e.ToTable("FpmsComplianceDocuments");
            e.Property(x => x.Title).IsRequired().HasMaxLength(ComplianceDocument.MaxTitleLength);
            e.Property(x => x.DocumentNumber).IsRequired().HasMaxLength(ComplianceDocument.MaxNumberLength);
            e.Property(x => x.IssuingAgency).HasMaxLength(ComplianceDocument.MaxAgencyLength);
            e.Property(x => x.Notes).HasMaxLength(ComplianceDocument.MaxNotesLength);
            e.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Preset).WithMany().HasForeignKey(x => x.PresetId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.ExpiryDate });
            // One current record per reference number within a category (archived records are history).
            e.HasIndex(x => new { x.TenantId, x.CategoryId, x.DocumentNumber }).IsUnique().HasFilter("[IsDeleted] = 0 AND [IsArchived] = 0");
        });

        b.Entity<FarmNotification>(e =>
        {
            e.ToTable("FpmsNotifications");
            e.Property(x => x.Message).IsRequired().HasMaxLength(FarmNotification.MaxMessageLength);
            e.Property(x => x.RelatedRecordType).HasMaxLength(FarmNotification.MaxTypeLength);
            e.HasIndex(x => new { x.TenantId, x.CreatedAtUtc });
            e.HasIndex(x => new { x.TenantId, x.Type, x.RelatedRecordId });
        });

        // DEC-188: an unusual value found when an entry was saved, kept until it is answered.
        b.Entity<Capstone.Production.EntryFlag>(e =>
        {
            e.ToTable("FpmsEntryFlags");
            e.Property(x => x.Kind).IsRequired().HasMaxLength(Capstone.Production.EntryFlag.MaxKindLength);
            e.Property(x => x.Message).IsRequired().HasMaxLength(Capstone.Production.EntryFlag.MaxMessageLength);
            e.Property(x => x.Reason).HasMaxLength(Capstone.Production.EntryFlag.MaxReasonLength);
            e.Property(x => x.EntryLabel).HasMaxLength(Capstone.Production.EntryFlag.MaxLabelLength);
            e.HasIndex(x => new { x.TenantId, x.Status });
            e.HasIndex(x => new { x.TenantId, x.Record, x.RecordId });
        });

        b.Entity<FarmNotificationRead>(e =>
        {
            e.ToTable("FpmsNotificationReads");
            e.HasIndex(x => new { x.TenantId, x.UserId, x.NotificationId }).IsUnique();
        });

        b.Entity<PondNamePrefix>(e =>
        {
            e.ToTable("FpmsPondNamePrefixes");
            e.Property(x => x.Name).IsRequired().HasMaxLength(PondNamePrefix.MaxNameLength);
            e.Property(x => x.ShortCode).IsRequired().HasMaxLength(PondNamePrefix.MaxShortCodeLength);
            e.HasIndex(x => new { x.TenantId, x.Name }).IsUnique().HasFilter(NotDeleted);
            e.HasIndex(x => new { x.TenantId, x.ShortCode }).IsUnique().HasFilter(NotDeleted);
        });

        b.Entity<Pond>(e =>
        {
            e.ToTable("FpmsPonds");
            e.Property(x => x.PondCode).IsRequired().HasMaxLength(Pond.MaxCodeLength);
            e.HasOne(x => x.Prefix).WithMany().HasForeignKey(x => x.PrefixId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.PrefixId, x.Number }).IsUnique().HasFilter(NotDeleted);
            e.HasIndex(x => new { x.TenantId, x.LotNumber }).IsUnique().HasFilter("[LotNumber] IS NOT NULL"); // DEC-83, never reused
            e.Property(x => x.AreaM2).HasPrecision(10, 2);
            e.Property(x => x.LengthM).HasPrecision(8, 2);
            e.Property(x => x.WidthM).HasPrecision(8, 2);
            e.Property(x => x.MaxDepthM).HasPrecision(5, 2);
            e.Property(x => x.InletType).HasMaxLength(Pond.MaxTypeLength);
            e.Property(x => x.OutletType).HasMaxLength(Pond.MaxTypeLength);
            e.Property(x => x.AerationSystem).HasMaxLength(Pond.MaxAerationLength);
            e.Property(x => x.Latitude).HasPrecision(9, 6);
            e.Property(x => x.Longitude).HasPrecision(9, 6);
            e.HasIndex(x => new { x.TenantId, x.PondCode }).IsUnique().HasFilter(NotDeleted);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_FpmsPonds_Area", "[AreaM2] > 0");
                t.HasCheckConstraint("CK_FpmsPonds_Depth", "[MaxDepthM] > 0");
                t.HasCheckConstraint("CK_FpmsPonds_Number", "[Number] BETWEEN 1 AND 999");
                t.HasCheckConstraint("CK_FpmsPonds_Construction", "[ConstructionType] IN (1, 2, 3)");
                t.HasCheckConstraint("CK_FpmsPonds_FarmingSystem", "[FarmingSystemOverride] IS NULL OR [FarmingSystemOverride] IN (1, 2, 3, 4)");
            });
        });

        b.Entity<BatchCulturePlan>(e =>
        {
            e.ToTable("FpmsBatchCulturePlans");
            e.Property(x => x.FeedingTimes).IsRequired().HasMaxLength(FeedingSchedule.MaxTimesLength);
            e.Property(x => x.WaterScheduleJson).IsRequired().HasMaxLength(4000);
            e.Property(x => x.Reason).HasMaxLength(BatchCulturePlan.MaxReasonLength);
            e.HasOne<PondBatch>().WithMany().HasForeignKey(x => x.BatchId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.BatchId, x.EffectiveFrom }).IsUnique().HasFilter(NotDeleted);
        });

        b.Entity<PondHistory>(e =>
        {
            e.ToTable("FpmsPondHistories");
            e.Property(x => x.Description).HasMaxLength(PondHistory.MaxDescriptionLength);
            e.HasOne<Pond>().WithMany().HasForeignKey(x => x.PondId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.PondId, x.ChangeDateUtc });
        });

        b.Entity<HatcherySource>(e =>
        {
            e.ToTable("FpmsHatcherySources");
            e.Property(x => x.Name).IsRequired().HasMaxLength(HatcherySource.MaxNameLength);
            e.Property(x => x.Address).HasMaxLength(HatcherySource.MaxAddressLength);
            e.Property(x => x.ContactPerson).HasMaxLength(HatcherySource.MaxShortLength);
            e.Property(x => x.Phone).HasMaxLength(50);
            e.Property(x => x.Email).HasMaxLength(HatcherySource.MaxEmailLength);
            e.Property(x => x.BfarAccreditationNo).HasMaxLength(HatcherySource.MaxShortLength);
            e.Property(x => x.ShortCode).IsRequired().HasMaxLength(HatcherySource.MaxShortCodeLength);
            e.HasIndex(x => new { x.TenantId, x.ShortCode }).IsUnique().HasFilter(NotDeleted);
            // DEC-207: one hatchery per name, also when two people save the same new name at once.
            e.HasIndex(x => new { x.TenantId, x.Name }).IsUnique().HasFilter(NotDeleted);
        });

        // DEC-162: photos and scans of papers kept with a hatchery or a fry delivery.
        b.Entity<Capstone.Documents.StoredFile>(e =>
        {
            e.ToTable("FpmsStoredFiles");
            e.Property(x => x.FileName).IsRequired().HasMaxLength(Capstone.Documents.StoredFile.MaxFileNameLength);
            e.Property(x => x.ContentType).IsRequired().HasMaxLength(Capstone.Documents.StoredFile.MaxContentTypeLength);
            e.Property(x => x.Title).HasMaxLength(Capstone.Documents.StoredFile.MaxTitleLength);
            e.Property(x => x.Content).IsRequired();
            e.HasIndex(x => new { x.TenantId, x.OwnerType, x.OwnerId });
        });

        b.Entity<HatcheryCertificate>(e =>
        {
            e.ToTable("FpmsHatcheryCertificates");
            e.Property(x => x.CertificateNo).IsRequired().HasMaxLength(HatcheryCertificate.MaxNumberLength);
            e.Property(x => x.Notes).HasMaxLength(HatcheryCertificate.MaxNotesLength);
            e.HasOne<HatcherySource>().WithMany().HasForeignKey(x => x.HatcheryId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.HatcheryId, x.CertificateType, x.ExpiryDate });
        });

        // DEC-244: everyone working on the farm; a sign-in account is optional, one person per account.
        b.Entity<Person>(e =>
        {
            e.ToTable("FpmsPeople");
            e.Property(x => x.FirstName).IsRequired().HasMaxLength(Person.MaxNameLength);
            e.Property(x => x.MiddleName).HasMaxLength(Person.MaxNameLength);
            e.Property(x => x.LastName).IsRequired().HasMaxLength(Person.MaxNameLength);
            e.Property(x => x.Suffix).HasMaxLength(Person.MaxSuffixLength);
            e.Property(x => x.Phone).HasMaxLength(Person.MaxPhoneLength);
            e.Property(x => x.Address).HasMaxLength(Person.MaxAddressLength);
            e.Property(x => x.Position).HasMaxLength(Person.MaxPositionLength);
            e.Property(x => x.School).HasMaxLength(Person.MaxSchoolLength);
            e.Property(x => x.Course).HasMaxLength(Person.MaxCourseLength);
            e.Property(x => x.EmergencyName).HasMaxLength(Person.MaxNameLength * 2);
            e.Property(x => x.EmergencyRelationship).HasMaxLength(Person.MaxRelationshipLength);
            e.Property(x => x.EmergencyPhone).HasMaxLength(Person.MaxPhoneLength);
            e.Property(x => x.Notes).HasMaxLength(Person.MaxNotesLength);
            e.Ignore(x => x.FullName);
            e.HasIndex(x => new { x.TenantId, x.UserId }).IsUnique().HasFilter("[UserId] IS NOT NULL AND [IsDeleted] = 0");
            e.HasIndex(x => new { x.TenantId, x.Status, x.LastName });
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsPeople_Status", "[Status] IN (1, 2)"));
        });

        b.Entity<CredentialType>(e =>
        {
            e.ToTable("FpmsCredentialTypes");
            e.Property(x => x.Name).IsRequired().HasMaxLength(CredentialType.MaxNameLength);
            e.HasIndex(x => new { x.TenantId, x.Name }).IsUnique().HasFilter(NotDeleted);
        });

        b.Entity<PersonCredential>(e =>
        {
            e.ToTable("FpmsPersonCredentials");
            e.HasOne(x => x.CredentialType).WithMany().HasForeignKey(x => x.CredentialTypeId).OnDelete(DeleteBehavior.Restrict);
            e.Property(x => x.Number).HasMaxLength(PersonCredential.MaxNumberLength);
            e.Property(x => x.IssuedBy).HasMaxLength(PersonCredential.MaxIssuerLength);
            e.Property(x => x.Notes).HasMaxLength(PersonCredential.MaxNotesLength);
            e.HasOne<Person>().WithMany().HasForeignKey(x => x.PersonId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.PersonId, x.ExpiryDate });
        });

        b.Entity<Customer>(e =>
        {
            e.ToTable("FpmsCustomers");
            e.Property(x => x.Name).IsRequired().HasMaxLength(Customer.MaxNameLength);
            e.Property(x => x.ContactPerson).HasMaxLength(Customer.MaxShortLength);
            e.Property(x => x.Phone).HasMaxLength(50);
            e.Property(x => x.Email).HasMaxLength(Customer.MaxEmailLength);
            e.Property(x => x.Address).HasMaxLength(Customer.MaxAddressLength);
            // DEC-207: one customer per name, removed customers included (restore them instead).
            e.HasIndex(x => new { x.TenantId, x.Name }).IsUnique().HasFilter(NotDeleted);
        });

        b.Entity<InventoryItem>(e =>
        {
            e.ToTable("FpmsInventoryItems");
            e.Property(x => x.Brand).HasMaxLength(InventoryItem.MaxShortLength);
            e.Property(x => x.ProductName).IsRequired().HasMaxLength(InventoryItem.MaxNameLength);
            e.Property(x => x.FeedType).HasMaxLength(50);
            e.Property(x => x.Code).HasMaxLength(InventoryItem.MaxCodeLength);
            e.Property(x => x.Unit).IsRequired().HasMaxLength(10);
            e.Property(x => x.ReorderLevel).HasPrecision(14, 3);
            e.Property(x => x.PackSize).HasPrecision(14, 3);
            e.Property(x => x.PackLabel).HasMaxLength(InventoryItem.MaxPackLabelLength);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_FpmsInventoryItems_PackSize", "[PackSize] IS NULL OR [PackSize] > 0");
                t.HasCheckConstraint("CK_FpmsInventoryItems_Withdrawal", "[DefaultWithdrawalDays] IS NULL OR [DefaultWithdrawalDays] BETWEEN 0 AND 365");
            });
            e.Ignore(x => x.DisplayName);
            e.Ignore(x => x.EffectivePackLabel);
            e.HasIndex(x => new { x.TenantId, x.Brand, x.ProductName }).IsUnique().HasFilter(NotDeleted);
        });

        b.Entity<InventoryLot>(e =>
        {
            e.ToTable("FpmsInventoryLots");
            e.Property(x => x.LotNumber).IsRequired().HasMaxLength(InventoryLot.MaxLotLength);
            e.Property(x => x.Supplier).HasMaxLength(150);
            e.Property(x => x.UnitCost).HasPrecision(14, 4);
            e.HasOne(x => x.Item).WithMany().HasForeignKey(x => x.ItemId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.ItemId, x.LotNumber }).IsUnique().HasFilter(NotDeleted);
            e.Property(x => x.VoidReason).HasMaxLength(InventoryLot.MaxVoidReasonLength);
            e.HasIndex(x => new { x.TenantId, x.ReceiptId }); // DEC-246
            e.HasOne<StockSupplier>().WithMany().HasForeignKey(x => x.SupplierId).OnDelete(DeleteBehavior.Restrict); // DEC-247
        });

        b.Entity<StockSupplier>(e =>
        {
            e.ToTable("FpmsStockSuppliers");
            e.Property(x => x.Name).IsRequired().HasMaxLength(StockSupplier.MaxNameLength);
            e.Property(x => x.ContactPerson).HasMaxLength(StockSupplier.MaxShortLength);
            e.Property(x => x.Phone).HasMaxLength(50);
            e.Property(x => x.Address).HasMaxLength(StockSupplier.MaxAddressLength);
            e.Property(x => x.Notes).HasMaxLength(StockSupplier.MaxNotesLength);
            e.HasIndex(x => new { x.TenantId, x.Name }).IsUnique().HasFilter(NotDeleted);
        });

        b.Entity<StockMovement>(e =>
        {
            e.ToTable("FpmsStockMovements");
            e.Property(x => x.Quantity).HasPrecision(14, 3);
            e.Property(x => x.UnitCost).HasPrecision(14, 4);
            e.Property(x => x.Reason).HasMaxLength(StockMovement.MaxReasonLength);
            e.HasOne(x => x.Lot).WithMany().HasForeignKey(x => x.LotId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.LotId, x.MovementDateUtc });
            e.HasIndex(x => new { x.TenantId, x.SourceLogId });
            e.HasIndex(x => new { x.TenantId, x.BatchId });
            // Seekable under ABP's "(@filterOff = 1 OR TenantId = @t)" predicate (D-26 performance).
            e.HasIndex(x => x.SourceLogId);
            e.HasIndex(x => new { x.LotId, x.MovementDateUtc });
            e.HasIndex(x => x.BatchId);
            e.HasIndex(x => x.FeedingSessionId);
            e.HasIndex(x => x.PreparationEntryId);
            e.HasOne<PondPreparationEntry>().WithMany().HasForeignKey(x => x.PreparationEntryId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<FeedingSession>().WithMany().HasForeignKey(x => x.FeedingSessionId).OnDelete(DeleteBehavior.Restrict);
            // One-way source link: a usage (and its reversals) has a log or a feeding session, never both (spec Section 5).
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsStockMovements_OneSource", "(CASE WHEN [SourceLogId] IS NULL THEN 0 ELSE 1 END) + (CASE WHEN [FeedingSessionId] IS NULL THEN 0 ELSE 1 END) + (CASE WHEN [PreparationEntryId] IS NULL THEN 0 ELSE 1 END) <= 1"));
        });

        b.Entity<FeedingSession>(e =>
        {
            e.ToTable("FpmsFeedingSessions");
            e.Property(x => x.Notes).HasMaxLength(FeedingSession.MaxNotesLength);
            e.Property(x => x.VoidReason).HasMaxLength(FeedingSession.MaxVoidReasonLength);
            e.Property(x => x.FedAtTime).HasMaxLength(FeedingSession.MaxFedAtLength);
            e.Property(x => x.Status).HasDefaultValue(FeedingStatus.Fed);
            e.Property(x => x.TrayStatus).HasDefaultValue(FeedingTrayStatus.NotChecked);
            e.Property(x => x.TrayLeftoverPct).HasMaxLength(4 * FeedingSession.MaxTrays);
            e.HasOne(x => x.Batch).WithMany().HasForeignKey(x => x.BatchId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.BatchId, x.FeedDate, x.Session }).IsUnique().HasFilter(NotDeleted);
            e.HasIndex(x => new { x.TenantId, x.ClientRequestId }).IsUnique();
            e.HasIndex(x => new { x.BatchId, x.FeedDate });
        });

        b.Entity<FryDelivery>(e =>
        {
            e.ToTable("FpmsFryDeliveries");
            e.Property(x => x.FryReceiptNo).HasMaxLength(FryDelivery.MaxReceiptNoLength);
            e.Property(x => x.CostPhp).HasPrecision(14, 2);
            e.Property(x => x.Notes).HasMaxLength(FryDelivery.MaxNotesLength);
            e.Property(x => x.SfscNo).HasMaxLength(FryDelivery.MaxPermitLength);
            e.Property(x => x.FarmReference).HasMaxLength(FryDelivery.MaxFarmReferenceLength);
            e.Ignore(x => x.IsStockingFinished);
            e.HasOne(x => x.Hatchery).WithMany().HasForeignKey(x => x.HatcheryId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.HatcheryId, x.FryReceiptNo }).IsUnique().HasFilter($"{NotDeleted} AND [FryReceiptNo] IS NOT NULL");
            e.HasIndex(x => new { x.TenantId, x.DeliveryDate });
            e.HasIndex(x => new { x.TenantId, x.FarmReference });
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_FpmsFryDeliveries_PlReceived", "[PlReceived] IS NULL OR ([PlReceived] > 0 AND [PlReceived] <= 10000000)");
                t.HasCheckConstraint("CK_FpmsFryDeliveries_PlOrdered", "[PlOrdered] IS NULL OR ([PlOrdered] > 0 AND [PlOrdered] <= 10000000)");
                t.HasCheckConstraint("CK_FpmsFryDeliveries_PlAge", "[PlAgeDays] IS NULL OR [PlAgeDays] BETWEEN 1 AND 60");
                t.HasCheckConstraint("CK_FpmsFryDeliveries_Cost", "[CostPhp] IS NULL OR [CostPhp] >= 0");
                t.HasCheckConstraint("CK_FpmsFryDeliveries_CountMethod", "[CountMethod] IN (0, 1)");
                t.HasCheckConstraint("CK_FpmsFryDeliveries_BagCount", "[BagCount] IS NULL OR [BagCount] BETWEEN 1 AND 1000");
            });
        });

        b.Entity<FryDeliveryPondAllocation>(e =>
        {
            e.ToTable("FpmsFryDeliveryPondAllocations");
            e.Ignore(x => x.IsActive);
            e.HasOne<FryDelivery>().WithMany().HasForeignKey(x => x.DeliveryId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Pond).WithMany().HasForeignKey(x => x.PondId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<PondBatch>().WithMany().HasForeignKey(x => x.PondBatchId).OnDelete(DeleteBehavior.Restrict);
            // One active reservation per pond across all deliveries. Fulfilled/released rows remain as history.
            e.HasIndex(x => new { x.TenantId, x.PondId }).IsUnique()
                .HasFilter("[ReleasedAtUtc] IS NULL AND [FulfilledAtUtc] IS NULL AND [IsDeleted] = 0")
                .HasDatabaseName("UX_FpmsFryDeliveryPondAllocations_OneActivePerPond");
            e.HasIndex(x => new { x.TenantId, x.DeliveryId });
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsFryDeliveryPondAllocations_PlannedPlCount", "[PlannedPlCount] > 0 AND [PlannedPlCount] <= 10000000"));
        });

        b.Entity<FryDeliveryBag>(e =>
        {
            e.ToTable("FpmsFryDeliveryBags");
            e.HasOne<FryDelivery>().WithMany().HasForeignKey(x => x.DeliveryId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.DeliveryId });
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_FpmsFryDeliveryBags_PlCount", "[PlCount] > 0 AND [PlCount] <= 10000000");
                t.HasCheckConstraint("CK_FpmsFryDeliveryBags_BagNo", "[BagNo] BETWEEN 1 AND 1000");
            });
        });

        b.Entity<FryDeliveryShortfall>(e =>
        {
            e.ToTable("FpmsFryDeliveryShortfalls");
            e.Property(x => x.Note).HasMaxLength(FryDeliveryShortfall.MaxNoteLength);
            e.HasOne<FryDelivery>().WithMany().HasForeignKey(x => x.DeliveryId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.DeliveryId });
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_FpmsFryDeliveryShortfalls_Count", "[Count] > 0");
                t.HasCheckConstraint("CK_FpmsFryDeliveryShortfalls_Reason", "[Reason] IN (1, 2, 3, 4, 5)");
            });
        });

        b.Entity<Capstone.Health.BackupRun>(e =>
        {
            e.ToTable("FpmsBackupRuns");
            e.Property(x => x.FileName).HasMaxLength(Capstone.Health.BackupRun.MaxFileNameLength);
            e.Property(x => x.Message).HasMaxLength(Capstone.Health.BackupRun.MaxMessageLength);
            e.Property(x => x.Host).HasMaxLength(Capstone.Health.BackupRun.MaxHostLength);
            e.HasIndex(x => new { x.Kind, x.StartedAtUtc });
        });

        b.Entity<ReopenEvent>(e =>
        {
            e.ToTable("FpmsReopenEvents");
            e.Property(x => x.Reason).IsRequired().HasMaxLength(ReopenEvent.MaxReasonLength);
            e.HasIndex(x => new { x.TenantId, x.EntityType, x.EntityId });
        });

        b.Entity<FarmParameterRange>(e =>
        {
            e.ToTable("FpmsFarmParameterRanges");
            e.Property(x => x.ParameterCode).IsRequired().HasMaxLength(ParameterDefinition.MaxCodeLength);
            e.Property(x => x.OptimalMin).HasPrecision(10, 3);
            e.Property(x => x.OptimalMax).HasPrecision(10, 3);
            e.HasIndex(x => new { x.TenantId, x.ParameterCode }).IsUnique().HasFilter(NotDeleted);
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsFarmParameterRanges_MinMax", "[OptimalMin] IS NULL OR [OptimalMax] IS NULL OR [OptimalMin] <= [OptimalMax]"));
        });

        b.Entity<FarmDensityBand>(e =>
        {
            e.ToTable("FpmsFarmDensityBands");
            e.Property(x => x.MinPlM2).HasPrecision(8, 2);
            e.Property(x => x.MaxPlM2).HasPrecision(8, 2);
            e.HasIndex(x => new { x.TenantId, x.FarmingSystem, x.ConstructionType }).IsUnique().HasFilter(NotDeleted);
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsFarmDensityBands_MinMax", "[MinPlM2] IS NULL OR [MaxPlM2] IS NULL OR [MinPlM2] <= [MaxPlM2]"));
        });

        b.Entity<FarmThreshold>(e =>
        {
            e.ToTable("FpmsFarmThresholds");
            e.Property(x => x.Code).IsRequired().HasMaxLength(FarmThreshold.MaxCodeLength);
            e.Property(x => x.Value).HasPrecision(10, 3);
            e.HasIndex(x => new { x.TenantId, x.Code }).IsUnique().HasFilter(NotDeleted);
        });

        b.Entity<FryDeliveryStatusChange>(e =>
        {
            e.ToTable("FpmsFryDeliveryStatusChanges");
            e.Property(x => x.Note).HasMaxLength(FryDeliveryStatusChange.MaxNoteLength);
            e.HasOne<FryDelivery>().WithMany().HasForeignKey(x => x.DeliveryId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.DeliveryId, x.ChangedAtUtc });
        });

        b.Entity<PondPreparationRound>(e =>
        {
            e.ToTable("FpmsPondPreparationRounds");
            e.Ignore(x => x.IsOpen);
            e.Ignore(x => x.IsPrepared);
            e.HasOne<Pond>().WithMany().HasForeignKey(x => x.PondId).OnDelete(DeleteBehavior.Restrict);
            // One open round per pond (spec Section 5).
            e.HasIndex(x => new { x.TenantId, x.PondId }).IsUnique().HasFilter("[UsedAtUtc] IS NULL AND [IsDeleted] = 0")
                .HasDatabaseName("UX_FpmsPondPreparationRounds_OneOpenRoundPerPond");
        });

        b.Entity<PondPreparationEntry>(e =>
        {
            e.ToTable("FpmsPondPreparationEntries");
            e.Property(x => x.Description).IsRequired().HasMaxLength(PondPreparationEntry.MaxDescriptionLength);
            e.Property(x => x.Kind).HasDefaultValue(PreparationEntryKind.Work);
            e.HasOne<PondPreparationRound>().WithMany().HasForeignKey(x => x.RoundId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.RoundId, x.ObservedAtUtc });
            e.HasIndex(x => new { x.TenantId, x.ClientRequestId }).IsUnique();
        });

        b.Entity<ProductionCycle>(e =>
        {
            e.ToTable("FpmsProductionCycles");
            e.Property(x => x.CycleCode).IsRequired().HasMaxLength(ProductionCycle.MaxCodeLength);
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsCycles_Outcome", "[Outcome] IS NULL OR [Outcome] IN (1, 2)"));
            e.Ignore(x => x.IsClosed);
            e.HasOne(x => x.FryDelivery).WithMany().HasForeignKey(x => x.FryDeliveryId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.CycleCode }).IsUnique().HasFilter(NotDeleted);
            // One cycle per delivery (spec Section 5).
            e.HasIndex(x => new { x.TenantId, x.FryDeliveryId }).IsUnique().HasFilter(NotDeleted);
            e.HasIndex(x => new { x.TenantId, x.Status });
        });

        // DEC-127: who looks after a batch, one row per person.
        b.Entity<BatchTechnician>(e =>
        {
            e.ToTable("FpmsBatchTechnicians");
            e.HasOne<PondBatch>().WithMany(x => x.Technicians).HasForeignKey(x => x.BatchId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.BatchId, x.UserId }).IsUnique();
            e.HasIndex(x => new { x.TenantId, x.UserId });
        });

        b.Entity<PondBatch>(e =>
        {
            e.ToTable("FpmsPondBatches");
            e.Property(x => x.BatchCode).IsRequired().HasMaxLength(PondBatch.MaxCodeLength);
            e.Property(x => x.Letter).IsRequired().HasMaxLength(PondBatch.MaxLetterLength);
            e.Property(x => x.PondAreaM2AtStocking).HasPrecision(10, 2);
            e.Property(x => x.InitialSurvivalEstimatePct).HasPrecision(5, 2);
            e.Property(x => x.TargetHarvestAbwG).HasPrecision(6, 2);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_FpmsBatches_TargetHarvestAbw", "[TargetHarvestAbwG] IS NULL OR [TargetHarvestAbwG] BETWEEN 0.1 AND 60");
                t.HasCheckConstraint("CK_FpmsBatches_MaxCultureDays", "[MaxCultureDays] IS NULL OR [MaxCultureDays] BETWEEN 1 AND 180");
            });
            e.Property(x => x.HatcheryCertificationStatusAtStocking).HasMaxLength(500);
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsBatches_DensityFlag", "[DensityFlag] IS NULL OR [DensityFlag] IN (1, 2, 3)"));
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsBatches_SystemSnapshot", "[FarmingSystemAtStocking] IS NULL OR [FarmingSystemAtStocking] IN (1, 2, 3, 4)"));
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsBatches_ConstructionSnapshot", "[ConstructionTypeAtStocking] IS NULL OR [ConstructionTypeAtStocking] IN (1, 2, 3)"));
            e.Property(x => x.FinalAbwG).HasPrecision(8, 2);
            e.Property(x => x.FinalFcr).HasPrecision(8, 3);
            e.Property(x => x.SurvivalRatePct).HasPrecision(6, 2);
            e.Property(x => x.TotalHarvestKg).HasPrecision(14, 3);
            e.Property(x => x.TotalFeedKg).HasPrecision(14, 3);
            e.Ignore(x => x.IsOpen);
            e.Ignore(x => x.StockingDensityPerM2);
            e.HasOne(x => x.Cycle).WithMany().HasForeignKey(x => x.CycleId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Pond).WithMany().HasForeignKey(x => x.PondId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<PondPreparationRound>().WithMany().HasForeignKey(x => x.PreparationRoundId).OnDelete(DeleteBehavior.Restrict);
            // DEC-209: the accreditation in force when the batch was stocked.
            e.HasOne<HatcheryCertificate>().WithMany().HasForeignKey(x => x.HatcheryAccreditationId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.BatchCode }).IsUnique().HasFilter(NotDeleted);
            e.HasIndex(x => new { x.TenantId, x.CycleId, x.Letter }).IsUnique().HasFilter(NotDeleted);
            e.HasIndex(x => x.PreparationRoundId).IsUnique().HasFilter("[PreparationRoundId] IS NOT NULL AND [IsDeleted] = 0");
            // One open batch per pond (D-08). Status 5 = Closed.
            e.HasIndex(x => new { x.TenantId, x.PondId }).IsUnique().HasFilter("[Status] <> 5 AND [IsDeleted] = 0")
                .HasDatabaseName("UX_FpmsPondBatches_OneOpenBatchPerPond");
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_FpmsPondBatches_Stocking", "[IsDeleted] = 1 OR ([StockedAtUtc] IS NOT NULL AND [StockingDate] IS NOT NULL AND [PlCountStocked] > 0)");
                t.HasCheckConstraint("CK_FpmsPondBatches_Acclimation", "[AcclimationMinutes] IS NULL OR [AcclimationMinutes] BETWEEN 0 AND 600");
                t.HasCheckConstraint("CK_FpmsPondBatches_Survival", "[InitialSurvivalEstimatePct] IS NULL OR [InitialSurvivalEstimatePct] BETWEEN 0 AND 100");
            });
            e.HasIndex(x => new { x.TenantId, x.Status });
        });

        b.Entity<ProductionLog>(e =>
        {
            e.ToTable("FpmsProductionLogs");
            e.Property(x => x.Notes).HasMaxLength(ProductionLog.MaxNotesLength);
            e.Property(x => x.VoidReason).HasMaxLength(ProductionLog.MaxVoidReasonLength);
            e.HasOne(x => x.Batch).WithMany().HasForeignKey(x => x.BatchId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Pond>().WithMany().HasForeignKey(x => x.PondId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.BatchId, x.LogType, x.ObservedAtUtc });
            e.HasIndex(x => new { x.BatchId, x.ObservedAtUtc }); // seekable under the tenant filter (D-26)
            e.HasIndex(x => x.ObservedAtUtc);
            e.HasIndex(x => new { x.TenantId, x.ClientRequestId }).IsUnique();
            e.HasOne(x => x.GrowthSampling).WithOne().HasForeignKey<GrowthSamplingDetail>(d => d.Id).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.ChemicalApplication).WithOne().HasForeignKey<ChemicalApplicationDetail>(d => d.Id).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Mortality).WithOne().HasForeignKey<MortalityDetail>(d => d.Id).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.PostProduction).WithOne().HasForeignKey<PostProductionDetail>(d => d.Id).OnDelete(DeleteBehavior.Restrict);
            e.HasMany(x => x.Measurements).WithOne().HasForeignKey(m => m.LogId).OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<GrowthSamplingDetail>(e =>
        {
            e.ToTable("FpmsGrowthSamplingDetails");
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.TotalSampleWeightG).HasPrecision(10, 2);
            e.Property(x => x.AbwG).HasPrecision(10, 2);
            e.Property(x => x.EstimatedSurvivalPct).HasPrecision(5, 2);
            // A sample is both numbers or neither (direct ABW or survival-only observation, DEC-97, C-02); at least ABW or survival is required.
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsGrowth_Sample", "([SampleCount] IS NULL AND [TotalSampleWeightG] IS NULL) OR ([SampleCount] > 0 AND [TotalSampleWeightG] > 0)"));
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsGrowth_Abw", "[AbwG] IS NULL OR ([AbwG] > 0 AND [AbwG] <= 60)"));
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsGrowth_ValueRequired", "[AbwG] IS NOT NULL OR [EstimatedSurvivalPct] IS NOT NULL"));
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsGrowth_EstimatedSurvival", "[EstimatedSurvivalPct] IS NULL OR ([EstimatedSurvivalPct] >= 0 AND [EstimatedSurvivalPct] <= 100)"));
        });

        b.Entity<ChemicalApplicationDetail>(e =>
        {
            e.ToTable("FpmsChemicalApplicationDetails");
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.Reason).HasMaxLength(ChemicalApplicationDetail.MaxReasonLength);
            e.Property(x => x.Dosage).HasPrecision(14, 4);
            e.Property(x => x.DosageUnit).HasMaxLength(ChemicalApplicationDetail.MaxShortLength);
            e.Property(x => x.Method).HasMaxLength(ChemicalApplicationDetail.MaxMethodLength);
            e.Property(x => x.PrescriptionRef).HasMaxLength(ChemicalApplicationDetail.MaxPrescriptionLength);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_FpmsChemical_Dosage", "[Dosage] IS NULL OR [Dosage] >= 0");
                t.HasCheckConstraint("CK_FpmsChemical_Withdrawal", "[WithdrawalDays] IS NULL OR [WithdrawalDays] BETWEEN 0 AND 365");
            });
        });

        b.Entity<MortalityDetail>(e =>
        {
            e.ToTable("FpmsMortalityDetails");
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.Symptoms).HasMaxLength(MortalityDetail.MaxTextLength);
            e.Property(x => x.ResponseAction).HasMaxLength(MortalityDetail.MaxTextLength);
            e.Property(x => x.DiseaseName).HasMaxLength(MortalityDetail.MaxNameLength);
            e.Property(x => x.OtherCause).HasMaxLength(MortalityDetail.MaxTextLength);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_FpmsMortality_Count", "[Count] >= 0");
                t.HasCheckConstraint("CK_FpmsMortality_CauseFields", "([Cause] = 1 OR [DiseaseName] IS NULL) AND ([Cause] = 7 OR [OtherCause] IS NULL)");
            });
        });

        b.Entity<PostProductionDetail>(e =>
        {
            e.ToTable("FpmsPostProductionDetails");
            e.Property(x => x.Id).ValueGeneratedNever();
        });

        b.Entity<WaterQualityMeasurement>(e =>
        {
            e.ToTable("FpmsWaterQualityMeasurements");
            e.Property(x => x.ParameterCode).IsRequired().HasMaxLength(WaterQualityMeasurement.MaxCodeLength);
            e.Property(x => x.UnitCode).HasMaxLength(ParameterDefinition.MaxUnitLength);
            e.Property(x => x.ActionNote).HasMaxLength(WaterQualityMeasurement.MaxActionNoteLength);
            e.Property(x => x.Value).HasPrecision(12, 4);
            e.HasOne<ParameterDefinition>().WithMany().HasForeignKey(x => x.ParameterCode).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.LogId });
            e.HasIndex(x => new { x.LogId, x.ParameterCode }).IsUnique(); // one reading per parameter per log; seekable under the tenant filter (D-26)
            e.HasIndex(x => new { x.TenantId, x.IsOutOfRange });
            e.HasIndex(x => new { x.TenantId, x.IsOutOfRange, x.ResolvedAtUtc });
        });

        b.Entity<Harvest>(e =>
        {
            // DEC-133: one record per form submission; older records have none.
            e.HasIndex(x => new { x.TenantId, x.ClientRequestId }).IsUnique().HasFilter("[ClientRequestId] IS NOT NULL");
            e.ToTable("FpmsHarvests");
            e.Property(x => x.TotalKg).HasPrecision(14, 3);
            e.Property(x => x.AbwG).HasPrecision(8, 2);
            e.Property(x => x.AbwSampleWeightG).HasPrecision(12, 2);
            e.Property(x => x.EmergencyNote).HasMaxLength(Harvest.MaxEmergencyNoteLength);
            e.Property(x => x.LotCode).HasMaxLength(HarvestLotCoder.MaxLength);
            e.HasIndex(x => new { x.TenantId, x.LotCode }).IsUnique().HasFilter("[LotCode] IS NOT NULL"); // DEC-83, never reused
            e.HasOne(x => x.Batch).WithMany().HasForeignKey(x => x.BatchId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Customer).WithMany().HasForeignKey(x => x.CustomerId).OnDelete(DeleteBehavior.Restrict);
            // Child rows of the harvest (cascade): an edit replaces them by removing them from the collection, which deletes
            // them; with Restrict, EF Core tried to null their required HarvestId and threw. Harvests are soft-deleted, so the
            // database cascade never removes rows that are still in use; sale lines restrict a sold harvest.
            // Dispositions are append-only history: unlike replaceable crates, they must survive a harvest deletion attempt.
            e.HasMany(x => x.Disposals).WithOne().HasForeignKey(d => d.HarvestId).OnDelete(DeleteBehavior.Restrict);
            e.HasMany(x => x.Crates).WithOne().HasForeignKey(c => c.HarvestId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(x => new { x.TenantId, x.HarvestedAtUtc });
            e.HasIndex(x => new { x.TenantId, x.BatchId });
            e.HasIndex(x => x.BatchId); // seekable under the tenant filter (D-26)
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_FpmsHarvests_Kg", "[TotalKg] > 0");
                t.HasCheckConstraint("CK_FpmsHarvests_Type", "[HarvestType] IN (1, 2, 3)");
                t.HasCheckConstraint("CK_FpmsHarvests_Emergency",
                    "([HarvestType] = 3 AND [ShrimpLeft] IS NOT NULL AND [EmergencyReason] IN (1, 2, 3, 4, 5)) OR ([HarvestType] <> 3 AND [ShrimpLeft] IS NULL AND [EmergencyReason] IS NULL AND [EmergencyNote] IS NULL)");
                t.HasCheckConstraint("CK_FpmsHarvests_FinalCount", "[FinalCount] IS NULL OR [FinalCount] >= 0");
                t.HasCheckConstraint("CK_FpmsHarvests_Abw", "[AbwG] IS NULL OR ([AbwG] > 0 AND [AbwG] <= 60)");
                t.HasCheckConstraint("CK_FpmsHarvests_AbwSample",
                    "([AbwSampleWeightG] IS NULL AND [AbwSamplePieces] IS NULL) OR ([AbwSampleWeightG] > 0 AND [AbwSamplePieces] > 0)");
            });
        });

        b.Entity<HarvestCrate>(e =>
        {
            e.ToTable("FpmsHarvestCrates");
            e.Property(x => x.Kg).HasPrecision(10, 3);
            e.Property(x => x.TareKg).HasPrecision(10, 3);
            e.Property(x => x.GrossKg).HasPrecision(10, 3);
            e.Property(x => x.SaleKg).HasPrecision(10, 3);
            e.Ignore(x => x.SoldKg);
            e.Property(x => x.ContainerName).HasMaxLength(ContainerType.MaxNameLength);
            e.HasOne<ContainerType>().WithMany().HasForeignKey(x => x.ContainerTypeId).OnDelete(DeleteBehavior.Restrict);
            // The sale a crate was dispatched on (DEC-86). Voiding a sale clears it before the sale is soft-deleted.
            e.HasOne<Sale>().WithMany().HasForeignKey(x => x.SaleId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => x.SaleId);
            // Not unique: a save replaces the whole tally (delete then insert) and numbers it from 1 again.
            e.HasIndex(x => x.HarvestId);
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsHarvestCrates",
                "[Kg] > 0 AND [CrateNo] > 0 AND ([TareKg] IS NULL OR [TareKg] > 0) AND ([GrossKg] IS NULL OR [GrossKg] > [Kg]) AND ([SaleKg] IS NULL OR [SaleKg] > 0)"));
        });

        b.Entity<ContainerType>(e =>
        {
            e.ToTable("FpmsContainerTypes");
            e.Property(x => x.Name).IsRequired().HasMaxLength(ContainerType.MaxNameLength);
            e.Property(x => x.NominalKg).HasPrecision(10, 3);
            e.Property(x => x.TareKg).HasPrecision(10, 3);
            e.Property(x => x.Kind).IsRequired().HasMaxLength(ContainerType.MaxKindLength).HasDefaultValue(ContainerType.DefaultKind);
            e.HasOne<Customer>().WithMany().HasForeignKey(x => x.CustomerId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.TenantId, x.Name }).IsUnique().HasFilter(NotDeleted);
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsContainerTypes_Kg", "([NominalKg] IS NULL OR [NominalKg] > 0) AND ([TareKg] IS NULL OR [TareKg] > 0)"));
        });

        b.Entity<HarvestDisposal>(e =>
        {
            e.ToTable("FpmsHarvestDisposals");
            e.Property(x => x.Kg).HasPrecision(14, 3);
            e.Property(x => x.Note).HasMaxLength(HarvestDisposal.MaxNoteLength);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_FpmsHarvestDisposals_Kg", "[Kg] > 0");
                t.HasCheckConstraint("CK_FpmsHarvestDisposals_Reason", "[Reason] IN (1, 2, 3, 4)");
            });
        });

        b.Entity<Sale>(e =>
        {
            // DEC-133: one record per form submission; older records have none.
            e.HasIndex(x => new { x.TenantId, x.ClientRequestId }).IsUnique().HasFilter("[ClientRequestId] IS NOT NULL");
            e.ToTable("FpmsSales");
            e.Property(x => x.DispatchReceiptNo).IsRequired().HasMaxLength(Sale.MaxReceiptNoLength);
            e.Property(x => x.PaymentTerms).HasMaxLength(Sale.MaxTextLength);
            e.Property(x => x.VoidReason).HasMaxLength(Sale.MaxTextLength);
            e.Ignore(x => x.Total);
            e.Ignore(x => x.Paid);
            e.Ignore(x => x.Status);
            e.HasOne(x => x.Customer).WithMany().HasForeignKey(x => x.CustomerId).OnDelete(DeleteBehavior.Restrict);
            // Lines are replaced when a sale is edited (cascade, as for harvest child rows); a voided sale is soft-deleted.
            e.HasMany(x => x.Lines).WithOne().HasForeignKey(l => l.SaleId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(x => x.Payments).WithOne().HasForeignKey(p => p.SaleId).OnDelete(DeleteBehavior.Restrict);
            // DEC-228: box groups are replaced with the sale's lines when it is edited.
            e.HasMany(x => x.Boxes).WithOne().HasForeignKey(x => x.SaleId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(x => new { x.TenantId, x.SaleDate });
            // Never reused: unique across voided (soft-deleted) sales too.
            e.HasIndex(x => new { x.TenantId, x.DispatchReceiptNo }).IsUnique();
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsSales_DueDate", "[DueDate] IS NULL OR [DueDate] >= [SaleDate]"));
        });

        b.Entity<SaleBox>(e =>
        {
            e.ToTable("FpmsSaleBoxes");
            e.Property(x => x.Kg).HasPrecision(14, 3);
            e.Property(x => x.ContainerName).IsRequired().HasMaxLength(ContainerType.MaxNameLength);
            e.HasOne<ContainerType>().WithMany().HasForeignKey(x => x.ContainerTypeId).OnDelete(DeleteBehavior.Restrict);
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsSaleBoxes", "[Count] > 0 AND [Kg] > 0 AND [RowNo] > 0"));
        });

        b.Entity<SaleLine>(e =>
        {
            e.ToTable("FpmsSaleLines");
            e.Property(x => x.Kg).HasPrecision(14, 3);
            e.Property(x => x.CustomerAcceptedKg).HasPrecision(14, 3);
            e.Property(x => x.PricePerKg).HasPrecision(12, 2);
            e.Property(x => x.BasePricePerKg).HasPrecision(12, 2);
            e.Property(x => x.BaseGrams).HasPrecision(8, 2);
            e.Property(x => x.StepPerG).HasPrecision(12, 2);
            e.Property(x => x.PriceAbwG).HasPrecision(8, 2);
            e.Ignore(x => x.Amount);
            // DEC-191: a sale line sells from a harvest; a harvest with sales cannot be removed.
            e.HasOne(x => x.Harvest).WithMany().HasForeignKey(x => x.HarvestId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => x.HarvestId);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_FpmsSaleLines", "[Kg] > 0 AND [PricePerKg] >= 0 AND ([CustomerAcceptedKg] IS NULL OR [CustomerAcceptedKg] >= 0)");
                t.HasCheckConstraint("CK_FpmsSaleLines_PriceMethod", "[PriceMethod] IN (1, 2)");
            });
        });

        b.Entity<SalePayment>(e =>
        {
            // DEC-133: a payment request is unique per farm; older clients can continue to omit the id.
            e.HasIndex(x => new { x.TenantId, x.ClientRequestId }).IsUnique().HasFilter("[ClientRequestId] IS NOT NULL");
            e.ToTable("FpmsSalePayments");
            e.Property(x => x.Amount).HasPrecision(14, 2);
            e.Property(x => x.Method).HasMaxLength(50);
            e.Property(x => x.Note).HasMaxLength(SalePayment.MaxTextLength);
            e.HasIndex(x => new { x.TenantId, x.SaleId });
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsSalePayments_Amount", "[Amount] > 0"));
        });

        b.Entity<DensityBand>(e =>
        {
            e.ToTable("FpmsDensityBands");
            e.Property(x => x.MinPlM2).HasPrecision(8, 2);
            e.Property(x => x.MaxPlM2).HasPrecision(8, 2);
            e.Property(x => x.Source).HasMaxLength(DensityBand.MaxSourceLength);
            e.HasIndex(x => new { x.FarmingSystem, x.ConstructionType }).IsUnique();
        });

        b.Entity<ParameterDefinition>(e =>
        {
            e.ToTable("FpmsParameterDefinitions");
            e.Property(x => x.Id).HasColumnName("Code").HasMaxLength(ParameterDefinition.MaxCodeLength).ValueGeneratedNever();
            e.Property(x => x.Name).IsRequired().HasMaxLength(ParameterDefinition.MaxNameLength);
            e.Property(x => x.UnitCode).IsRequired().HasMaxLength(ParameterDefinition.MaxUnitLength);
            e.Property(x => x.PhysicalMin).HasPrecision(12, 4);
            e.Property(x => x.PhysicalMax).HasPrecision(12, 4);
            e.Property(x => x.OptimalMin).HasPrecision(12, 4);
            e.Property(x => x.OptimalMax).HasPrecision(12, 4);
            e.Property(x => x.GuidanceFrequency).HasMaxLength(100);
            e.Property(x => x.LowRecommendation).HasMaxLength(ParameterDefinition.MaxRecommendationLength);
            e.Property(x => x.HighRecommendation).HasMaxLength(ParameterDefinition.MaxRecommendationLength);
            e.Property(x => x.Source).HasMaxLength(ParameterDefinition.MaxSourceLength);
        });

        b.Entity<NumberSequence>(e =>
        {
            e.ToTable("FpmsNumberSequences");
            e.Property(x => x.Scope).IsRequired().HasMaxLength(NumberSequence.MaxScopeLength);
            e.HasIndex(x => new { x.TenantId, x.SequenceType, x.Scope }).IsUnique();
            e.ToTable(t => t.HasCheckConstraint("CK_FpmsNumberSequences_NextValue", "[NextValue] >= 1"));
        });
    }
}
