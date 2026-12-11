using Abp.UI;
using Capstone.Inventory;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using System;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>DEC-246: a stock receipt is one row with its own page; it is corrected or voided as a whole, and suppliers keep one spelling.</summary>
public class StockReceipts_Tests : FpmsTestBase
{
    private Guid Item(string name) => Q(c => c.InventoryItems.IgnoreQueryFilters().Single(i => i.ProductName == name).Id);

    private async Task<Guid> PondStockReceipt(string number, string supplier = "Bula Agrivet")
    {
        var results = await Resolve<InventoryAppService>().RecordReceiptLines(new RecordReceiptLinesInput
        {
            LotNumber = number, ReceivedDate = new DateOnly(2026, 10, 22), Supplier = supplier, Category = InventoryCategory.PondStock, Note = "Two sacks torn",
            Lines = new()
            {
                new() { ItemId = Item("Agricultural lime"), Quantity = 300, LineTotal = 2550 },
                new() { ItemId = Item("Bacillus probiotic"), Quantity = 5, LineTotal = 4250 },
            },
        });
        var lotId = results[0].LotId;
        return Q(c => c.InventoryLots.IgnoreQueryFilters().Single(l => l.Id == lotId).ReceiptId.Value);
    }

    [Fact]
    public async Task A_receipt_with_two_items_is_one_row_with_its_lines_on_its_page()
    {
        var id = await PondStockReceipt("SI-5001");
        var receipts = Resolve<StockReceiptAppService>();

        var row = (await receipts.GetAll()).Single(r => r.Number == "SI-5001");
        row.Id.ShouldBe(id);
        row.ItemCount.ShouldBe(2);
        row.Total.ShouldBe(6800m);
        row.Category.ShouldBe(InventoryCategory.PondStock);
        row.HasMissingCost.ShouldBeFalse();

        var page = await receipts.Get(id);
        page.Lines.Count.ShouldBe(2);
        page.Note.ShouldBe("Two sacks torn");
        page.IsUsed.ShouldBeFalse();
        page.Lines.ShouldAllBe(l => l.ReceiptKey == id);
    }

    [Fact]
    public async Task An_unused_receipt_is_corrected_as_a_whole_and_the_supplier_keeps_its_spelling()
    {
        var id = await PondStockReceipt("SI-5002");
        var receipts = Resolve<StockReceiptAppService>();
        await receipts.Update(new UpdateStockReceiptInput { Id = id, Number = "SI-5020", ReceivedDate = new DateOnly(2026, 10, 21), Supplier = "  bula   AGRIVET " });

        var page = await receipts.Get(id);
        page.Number.ShouldBe("SI-5020");
        page.ReceivedDate.ShouldBe(new DateOnly(2026, 10, 21));
        page.Supplier.ShouldBe("Bula Agrivet");
        page.Lines.ShouldAllBe(l => l.LotNumber == "SI-5020");
        page.SupplierId.ShouldNotBeNull();
        (await Resolve<StockSupplierAppService>().GetLookup()).Count(s => StockSuppliers.Key(s.Name) == "BULA AGRIVET").ShouldBe(1);
    }

    [Fact]
    public async Task Once_its_stock_is_used_the_date_stays_and_the_receipt_cannot_be_voided()
    {
        var id = await PondStockReceipt("SI-5003");
        var receipts = Resolve<StockReceiptAppService>();
        var lot = (await receipts.Get(id)).Lines.First();
        await Resolve<InventoryAppService>().RecordAdjustment(new RecordAdjustmentInput { LotId = lot.Id, Quantity = -10, Reason = "Count", Date = new DateOnly(2026, 10, 25) });

        (await receipts.Get(id)).IsUsed.ShouldBeTrue();
        await Should.ThrowAsync<UserFriendlyException>(() => receipts.Update(new UpdateStockReceiptInput { Id = id, Number = "SI-5003", ReceivedDate = new DateOnly(2026, 10, 20), Supplier = "Bula Agrivet" }));
        await receipts.Update(new UpdateStockReceiptInput { Id = id, Number = "SI-5030", ReceivedDate = new DateOnly(2026, 10, 22), Supplier = "Bula Agrivet" });
        (await receipts.Get(id)).Number.ShouldBe("SI-5030");
        await Should.ThrowAsync<UserFriendlyException>(() => receipts.Void(new VoidStockReceiptInput { Id = id, Reason = "Entered twice" }));
    }

    [Fact]
    public async Task A_receipt_entered_twice_is_found_and_voided_and_its_stock_leaves_the_inventory()
    {
        var lime = Item("Agricultural lime");
        decimal LimeOnHand() => Q(c => c.StockMovements.IgnoreQueryFilters().Where(m => !m.IsDeleted && m.Lot.ItemId == lime).Sum(m => m.Quantity));
        var limeBefore = LimeOnHand();
        var id = await PondStockReceipt("SI-5004");
        var receipts = Resolve<StockReceiptAppService>();

        (await receipts.FindSameNumber(" SI-5004 ", InventoryCategory.PondStock)).Single().Id.ShouldBe(id);
        (await receipts.FindSameNumber("SI-5004", InventoryCategory.Feed)).ShouldBeEmpty();

        await receipts.Void(new VoidStockReceiptInput { Id = id, Reason = "Entered twice" });
        (await receipts.GetAll()).ShouldNotContain(r => r.Id == id);
        await Should.ThrowAsync<UserFriendlyException>(() => receipts.Get(id));
        LimeOnHand().ShouldBe(limeBefore);
        Q(c => c.InventoryLots.IgnoreQueryFilters().Count(l => l.ReceiptId == id && l.IsDeleted && l.VoidReason == "Entered twice")).ShouldBe(2);
    }

    // ---------------------------------------------------------------- DEC-247: the Suppliers tab

    [Fact]
    public async Task A_supplier_typed_on_a_receipt_is_added_once_and_its_page_lists_its_receipts()
    {
        await PondStockReceipt("SI-5101", "Sapu Agri Trading");
        await PondStockReceipt("SI-5102", " sapu  agri TRADING");
        var suppliers = Resolve<StockSupplierAppService>();

        var row = (await suppliers.GetAll()).Single(s => s.Name == "Sapu Agri Trading");
        row.ReceiptCount.ShouldBe(2);
        row.PondStockReceiptCount.ShouldBe(2);
        row.FeedReceiptCount.ShouldBe(0);
        row.Total.ShouldBe(13600m);
        row.LastReceivedDate.ShouldBe(new DateOnly(2026, 10, 22));
        (await suppliers.GetAll()).Count(s => StockSuppliers.Key(s.Name) == "SAPU AGRI TRADING").ShouldBe(1);

        var page = await suppliers.Get(row.Id);
        page.Receipts.Select(r => r.Number).OrderBy(n => n).ShouldBe(new[] { "SI-5101", "SI-5102" });
    }

    [Fact]
    public async Task A_supplier_is_picked_by_id_edited_renamed_on_its_receipts_and_made_inactive()
    {
        var suppliers = Resolve<StockSupplierAppService>();
        var id = await suppliers.Save(new StockSupplierDto { Name = "Glan Feeds Depot", ContactPerson = "Mr. Lim", Phone = "0917 123 4567", Address = "Glan, Sarangani" });
        await Should.ThrowAsync<UserFriendlyException>(() => suppliers.Save(new StockSupplierDto { Name = "GLAN feeds  depot" }));

        var results = await Resolve<InventoryAppService>().RecordReceiptLines(new RecordReceiptLinesInput
        {
            LotNumber = "SI-5201", ReceivedDate = new DateOnly(2026, 10, 22), SupplierId = id, Category = InventoryCategory.PondStock,
            Lines = new() { new() { ItemId = Item("Agricultural lime"), Quantity = 100, LineTotal = 850 } },
        });
        var lotId = results[0].LotId;
        Q(c => c.InventoryLots.IgnoreQueryFilters().Single(l => l.Id == lotId).Supplier).ShouldBe("Glan Feeds Depot");

        await suppliers.Save(new StockSupplierDto { Id = id, Name = "Glan Feeds and Agri Depot", ContactPerson = "Mr. Lim", IsActive = true });
        Q(c => c.InventoryLots.IgnoreQueryFilters().Single(l => l.Id == lotId).Supplier).ShouldBe("Glan Feeds and Agri Depot");
        (await Resolve<StockReceiptAppService>().GetAll()).Single(r => r.Number == "SI-5201").Supplier.ShouldBe("Glan Feeds and Agri Depot");

        await suppliers.SetActive(new Capstone.Common.SetActiveInput { Id = id, IsActive = false });
        (await suppliers.GetLookup()).Single(s => s.Id == id).IsActive.ShouldBeFalse();
        (await suppliers.Get(id)).ReceiptCount.ShouldBe(1);
    }

    [Fact]
    public async Task Receipts_typed_before_the_suppliers_tab_get_one_supplier_per_name()
    {
        var lime = Item("Agricultural lime");
        UsingDbContext(null, c =>
        {
            var tenantId = c.InventoryItems.IgnoreQueryFilters().Single(i => i.Id == lime).TenantId;
            foreach (var (number, name) in new[] { ("OLD-1", "Kiamba Agrivet"), ("OLD-2", "kiamba  agrivet "), ("OLD-3", "Kiamba Agrivet") })
            {
                var lot = new InventoryLot { Id = Guid.NewGuid(), TenantId = tenantId, ItemId = lime, LotNumber = number, ReceivedDate = new DateOnly(2026, 9, 1), Supplier = name };
                c.InventoryLots.Add(lot);
                c.StockMovements.Add(new StockMovement { TenantId = tenantId, LotId = lot.Id, Type = StockMovementType.Receipt, Quantity = 50, UnitCost = 8, MovementDateUtc = new DateTime(2026, 9, 1, 4, 0, 0, DateTimeKind.Utc) });
            }
        });

        var row = (await Resolve<StockSupplierAppService>().GetAll()).Single(s => StockSuppliers.Key(s.Name) == "KIAMBA AGRIVET");
        row.Name.ShouldBe("Kiamba Agrivet");
        row.ReceiptCount.ShouldBe(3);
        Q(c => c.InventoryLots.IgnoreQueryFilters().Count(l => l.LotNumber.StartsWith("OLD-") && l.SupplierId == row.Id && l.Supplier == "Kiamba Agrivet")).ShouldBe(3);
    }
}
