import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AppRouteGuard } from '@shared/auth/auth-route-guard';
import { unsavedChangesGuard } from '@shared/fpms/unsaved-changes.guard';
import { AppComponent } from './app.component';

const page = (permission?: string) => ({ canActivate: [AppRouteGuard], canDeactivate: [unsavedChangesGuard], data: permission ? { permission } : {} });

const routes: Routes = [
    {
        path: '',
        component: AppComponent,
        children: [
            { path: '', pathMatch: 'full', redirectTo: 'overview' },
            // DEC-157: one Overview for everyone; the Owner's farm-wide figures and a technician's ponds are on it by role.
            { path: 'dashboard', redirectTo: 'overview' },
            { path: 'my-pond', redirectTo: 'overview' },
            { path: 'overview', title: 'Overview', loadComponent: () => import('./fpms/dashboard/dashboard.component').then((m) => m.DashboardComponent), ...page('Farm.Dashboard') },
            { path: 'help', title: 'Help', loadComponent: () => import('./fpms/account/help.component').then((m) => m.HelpComponent), ...page() },
            { path: 'account', title: 'My account', loadComponent: () => import('./fpms/account/my-account.component').then((m) => m.MyAccountComponent), ...page() },

            { path: 'farm/profile', title: 'Farm profile', loadComponent: () => import('./fpms/farm/profile.component').then((m) => m.FarmProfileComponent), ...page('Farm.Profile') },
            { path: 'farm/settings', title: 'Farm settings', loadComponent: () => import('./fpms/farm/settings.component').then((m) => m.FarmSettingsComponent), ...page('Farm.Settings') },
            { path: 'farm/standards', title: 'Farm standards', loadComponent: () => import('./fpms/farm/standards.component').then((m) => m.FarmStandardsComponent), ...page('Farm.Profile') },
            { path: 'farm/people', title: 'People', loadComponent: () => import('./fpms/farm/people.component').then((m) => m.PeopleComponent), ...page('Farm.Personnel') },
            { path: 'farm/people/:id', title: 'Person', loadComponent: () => import('./fpms/farm/person-detail.component').then((m) => m.PersonDetailComponent), ...page('Farm.Personnel') },
            { path: 'farm/licenses', title: 'Licenses and certificates', loadComponent: () => import('./fpms/farm/credential-types.component').then((m) => m.CredentialTypesComponent), ...page('Farm.Personnel') },
            { path: 'farm/users', title: 'Users', loadComponent: () => import('./fpms/farm/users.component').then((m) => m.FarmUsersComponent), ...page('Farm.Users') },
            { path: 'farm/documents', title: 'Documents', loadComponent: () => import('./fpms/farm/documents.component').then((m) => m.DocumentsComponent), ...page('Farm.Compliance') },
            { path: 'farm/documents/:id', title: 'Document', loadComponent: () => import('./fpms/farm/document-detail.component').then((m) => m.DocumentDetailComponent), ...page('Farm.Compliance') },
            { path: 'farm/activity', title: 'Activity log', loadComponent: () => import('./fpms/farm/activity.component').then((m) => m.ActivityComponent), ...page('Farm.ActivityLog') },

            { path: 'ponds', title: 'Ponds', loadComponent: () => import('./fpms/ponds/ponds.component').then((m) => m.PondsComponent), ...page('Farm.Ponds') },
            { path: 'ponds/prefixes', title: 'Pond name prefixes', loadComponent: () => import('./fpms/ponds/pond-prefixes.component').then((m) => m.PondPrefixesComponent), ...page('Farm.Ponds') },
            { path: 'ponds/new', title: 'New pond', loadComponent: () => import('./fpms/ponds/pond-detail.component').then((m) => m.PondDetailComponent), ...page('Farm.Ponds.Manage') },
            { path: 'ponds/:id', title: 'Pond', loadComponent: () => import('./fpms/ponds/pond-detail.component').then((m) => m.PondDetailComponent), ...page('Farm.Ponds') },

            { path: 'resources/fry-deliveries', title: 'Fry deliveries', loadComponent: () => import('./fpms/resources/fry-deliveries.component').then((m) => m.FryDeliveriesComponent), ...page('Farm.FryDeliveries') },
            { path: 'resources/fry-deliveries/:id', title: 'Fry delivery', loadComponent: () => import('./fpms/resources/fry-delivery-detail.component').then((m) => m.FryDeliveryDetailComponent), ...page('Farm.FryDeliveries') },
            { path: 'resources/hatcheries', title: 'Hatchery sources', loadComponent: () => import('./fpms/resources/hatcheries.component').then((m) => m.HatcheriesComponent), ...page('Farm.Hatcheries') },
            { path: 'resources/hatcheries/:id', title: 'Hatchery', loadComponent: () => import('./fpms/resources/hatchery-detail.component').then((m) => m.HatcheryDetailComponent), ...page('Farm.Hatcheries') },
            { path: 'resources/hatcheries/:id/accreditations/:certId', title: 'Accreditation', loadComponent: () => import('./fpms/resources/hatchery-accreditation.component').then((m) => m.HatcheryAccreditationComponent), ...page('Farm.Hatcheries') },
            { path: 'resources/buyers', redirectTo: 'resources/customers' },
            { path: 'resources/buyers/:id', redirectTo: 'resources/customers/:id' },
            { path: 'resources/customers', title: 'Customers', loadComponent: () => import('./fpms/resources/customers.component').then((m) => m.CustomersComponent), ...page('Farm.Customers') },
            { path: 'resources/customers/:id', title: 'Customer', loadComponent: () => import('./fpms/resources/customer-detail.component').then((m) => m.CustomerDetailComponent), ...page('Farm.Customers') },
            { path: 'inventory', title: 'Inventory', loadComponent: () => import('./fpms/inventory/inventory.component').then((m) => m.InventoryComponent), ...page('Farm.Inventory') },
            // DEC-159: Inventory's tabs. The same page shows each, by its route's view.
            { path: 'inventory/receipts', title: 'Stock receipts', loadComponent: () => import('./fpms/inventory/inventory.component').then((m) => m.InventoryComponent), ...page('Farm.Inventory'), data: { permission: 'Farm.Inventory', view: 'receipts' } },
            { path: 'inventory/receipts/:id', title: 'Stock receipt', loadComponent: () => import('./fpms/inventory/inventory-receipt.component').then((m) => m.InventoryReceiptComponent), ...page('Farm.Inventory') },
            // DEC-247: feed and pond stock suppliers.
            { path: 'inventory/suppliers', title: 'Suppliers', loadComponent: () => import('./fpms/inventory/suppliers.component').then((m) => m.SuppliersComponent), ...page('Farm.Inventory') },
            { path: 'inventory/suppliers/:id', title: 'Supplier', loadComponent: () => import('./fpms/inventory/supplier-detail.component').then((m) => m.SupplierDetailComponent), ...page('Farm.Inventory') },
            { path: 'inventory/use', title: 'Inventory usage', loadComponent: () => import('./fpms/inventory/inventory.component').then((m) => m.InventoryComponent), ...page('Farm.Reports'), data: { permission: 'Farm.Reports', view: 'use' } },
            { path: 'inventory/items/:id/lots', title: 'Inventory lots', loadComponent: () => import('./fpms/inventory/inventory-item-lots.component').then((m) => m.InventoryItemLotsComponent), ...page('Farm.Inventory') },
            { path: 'inventory/lots/:id', title: 'Inventory lot', loadComponent: () => import('./fpms/inventory/inventory-lot-detail.component').then((m) => m.InventoryLotDetailComponent), ...page('Farm.Inventory') },

            { path: 'production/cycles', title: 'Cycles', loadComponent: () => import('./fpms/production/cycles.component').then((m) => m.CyclesComponent), ...page('Farm.Production') },
            { path: 'production/cycles/:id', title: 'Cycle', loadComponent: () => import('./fpms/production/cycle-detail.component').then((m) => m.CycleDetailComponent), ...page('Farm.Production') },
            { path: 'production/batches', title: 'Batches', loadComponent: () => import('./fpms/production/batches.component').then((m) => m.BatchesComponent), ...page('Farm.Production') },
            { path: 'production/batches/:id', title: 'Batch', loadComponent: () => import('./fpms/production/batch-detail.component').then((m) => m.BatchDetailComponent), ...page('Farm.Production') },
            { path: 'production/create-batch', title: 'Stock a batch', loadComponent: () => import('./fpms/production/stock-batch.component').then((m) => m.CreateBatchComponent), ...page('Farm.Production.Stock') },
            // Keep the current page mounted behind the normal Stock a Batch wizard.

            { path: 'logbook', title: 'Logbooks', loadComponent: () => import('./fpms/logbook/logbook.component').then((m) => m.LogbookComponent), ...page('Farm.Logs') },
            { path: 'logbook/new', title: 'Record operations', loadComponent: () => import('./fpms/logbook/log-entry.component').then((m) => m.LogEntryComponent), ...page('Farm.Logs.Create') },
            { path: 'logbook/feeding', title: 'Feeding sheet', loadComponent: () => import('./fpms/logbook/feeding-sheet.component').then((m) => m.FeedingSheetComponent), ...page('Farm.Logs') },
            { path: 'logbook/feeding-sheet', redirectTo: 'logbook/feeding' },
            { path: 'logbook/status', redirectTo: 'overview/log-status' },
            { path: 'overview/log-status', title: 'Daily log status', loadComponent: () => import('./fpms/logbook/daily-status.component').then((m) => m.DailyStatusComponent), ...page('Farm.Logs') },
            { path: 'logbook/sheets', title: 'Printable log sheets', loadComponent: () => import('./fpms/logbook/log-sheets.component').then((m) => m.LogSheetsComponent), ...page('Farm.Logs') },
            { path: 'logbook/:id', title: 'Log entry', loadComponent: () => import('./fpms/logbook/log-entry.component').then((m) => m.LogEntryComponent), ...page('Farm.Logs') },

            { path: 'harvests', title: 'Harvests', loadComponent: () => import('./fpms/harvest/harvests.component').then((m) => m.HarvestsComponent), ...page('Farm.Harvests') },
            { path: 'harvests/blank-tally', title: 'Blank tally sheet', loadComponent: () => import('./fpms/harvest/blank-tally.component').then((m) => m.BlankTallyComponent), ...page('Farm.Harvests') },
            // DEC-236: no container setup; the old addresses go to the harvests.
            { path: 'harvests/crate-types', redirectTo: 'harvests' },
            { path: 'farm/settings/document-types', title: 'Document types', loadComponent: () => import('./fpms/farm/document-types.component').then((m) => m.DocumentTypesComponent), ...page('Farm.Compliance') },
            { path: 'farm/settings/item-types', title: 'Item types', loadComponent: () => import('./fpms/farm/item-types.component').then((m) => m.ItemTypesComponent), ...page('Farm.Inventory') },
            // DEC-278: the farm's list of harvest containers (names only), tidied here; harvests add to it as they are typed.
            { path: 'farm/settings/harvest-containers', title: 'Harvest containers', loadComponent: () => import('./fpms/farm/harvest-containers.component').then((m) => m.HarvestContainersComponent), ...page('Farm.Harvests') },
            { path: 'farm/settings/crate-types', redirectTo: 'harvests' },
            { path: 'harvests/:id/tally', title: 'Harvest tally sheet', loadComponent: () => import('./fpms/harvest/tally-print.component').then((m) => m.TallyPrintComponent), ...page('Farm.Harvests') },
            { path: 'harvests/new', title: 'Record harvest', loadComponent: () => import('./fpms/harvest/harvest-entry.component').then((m) => m.HarvestEntryComponent), ...page('Farm.Harvests.Create') },
            { path: 'harvests/:id', title: 'Harvest', loadComponent: () => import('./fpms/harvest/harvest-entry.component').then((m) => m.HarvestEntryComponent), ...page('Farm.Harvests') },

            { path: 'sales', title: 'Sales', loadComponent: () => import('./fpms/sales/sales.component').then((m) => m.SalesComponent), ...page('Farm.Sales') },
            { path: 'sales/new', title: 'Add sale', loadComponent: () => import('./fpms/sales/sale-entry.component').then((m) => m.SaleEntryComponent), ...page('Farm.Sales') },
            { path: 'sales/:id/edit', title: 'Edit sale', loadComponent: () => import('./fpms/sales/sale-entry.component').then((m) => m.SaleEntryComponent), ...page('Farm.Sales') },
            { path: 'sales/:id/tally', title: "Customer's tally sheet", loadComponent: () => import('./fpms/sales/customer-tally.component').then((m) => m.CustomerTallyComponent), ...page('Farm.Sales') },
            { path: 'sales/:id/receipt', title: 'Dispatch receipt', loadComponent: () => import('./fpms/sales/sale-print.component').then((m) => m.SalePrintComponent), ...page('Farm.Sales') },
            { path: 'sales/:id', title: 'Sale', loadComponent: () => import('./fpms/sales/sale-detail.component').then((m) => m.SaleDetailComponent), ...page('Farm.Sales') },
            { path: 'reports/finance/:cycleId', title: 'Cycle finance', loadComponent: () => import('./fpms/reports/cycle-finance-detail.component').then((m) => m.CycleFinanceDetailComponent), ...page('Farm.Reports') },
            { path: 'reports/trace/lot/:code', title: 'Lot trace report', loadComponent: () => import('./fpms/reports/trace-report.component').then((m) => m.TraceReportComponent), ...page('Farm.Reports') },
            { path: 'reports/trace/:id', title: 'Trace report', loadComponent: () => import('./fpms/reports/trace-report.component').then((m) => m.TraceReportComponent), ...page('Farm.Reports') },
            { path: 'reports', title: 'Reports', loadComponent: () => import('./fpms/reports/reports.component').then((m) => m.ReportsComponent), ...page('Farm.Reports') },

            { path: 'system/farms', title: 'Farms', loadComponent: () => import('./fpms/system/system-farms.component').then((m) => m.SystemFarmsComponent), ...page('System.Farms') },
            { path: 'system/recovery', title: 'Account recovery', loadComponent: () => import('./fpms/system/recovery.component').then((m) => m.RecoveryComponent), ...page('System.AccountRecovery') },
            { path: 'system/reference', title: 'Reference data', loadComponent: () => import('./fpms/system/reference-data.component').then((m) => m.ReferenceDataComponent), ...page('System.ReferenceData') },
            { path: 'system/health', title: 'System health', loadComponent: () => import('./fpms/system/health.component').then((m) => m.HealthComponent), ...page('System.Health') },
            { path: 'system/logs', title: 'Security and error logs', loadComponent: () => import('./fpms/system/security-logs.component').then((m) => m.SecurityLogsComponent), ...page('System.Logs') },
        ],
    },
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule],
})
export class AppRoutingModule {}
