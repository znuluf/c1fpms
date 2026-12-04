import { Component, inject, Injector, OnInit, Renderer2 } from '@angular/core';
import { AppComponentBase } from '@shared/app-component-base';
import { SignalRAspNetCoreHelper } from '@shared/helpers/SignalRAspNetCoreHelper';
import { LayoutStoreService } from '@shared/layout/layout-store.service';
import { HeaderComponent } from './layout/header.component';
import { SidebarComponent } from './layout/sidebar.component';
import { RouterOutlet } from '@angular/router';
import { FooterComponent } from './layout/footer.component';
import { HealthBannerComponent } from './layout/health-banner.component';
import { HarvestWeight } from '@shared/fpms/harvest-weight';
import { FarmTime } from '@shared/fpms/farm-time';
import { BRAND } from '@shared/fpms/brand';
import { ProgressBarComponent } from './layout/progress-bar.component';
import { SectionTabsComponent } from './layout/section-tabs.component';
import { LogDrawerComponent } from './layout/log-drawer.component';
import { AttentionDrawerComponent } from './layout/attention-drawer.component';
import { ReviewHostComponent, ToastHostComponent } from '@shared/fpms/feedback';
import { OutboxPanelComponent } from './layout/header-outbox.component';
import { FpmsOutbox } from '@shared/fpms/outbox';
import { applyNavMode } from '@shared/fpms/nav-mode';
import { PhoneTabbarComponent } from './layout/phone-tabbar.component';

@Component({
    templateUrl: './app.component.html',
    standalone: true,
    imports: [HeaderComponent, SidebarComponent, RouterOutlet, FooterComponent, HealthBannerComponent, ProgressBarComponent, SectionTabsComponent, LogDrawerComponent, AttentionDrawerComponent, OutboxPanelComponent, ReviewHostComponent, ToastHostComponent, PhoneTabbarComponent],
})
export class AppComponent extends AppComponentBase implements OnInit {
    sidebarExpanded: boolean;
    private readonly outbox = inject(FpmsOutbox);

    constructor(
        injector: Injector,
        private renderer: Renderer2,
        private _layoutStore: LayoutStoreService
    ) {
        super(injector);
    }

    ngOnInit(): void {
        this.renderer.addClass(document.body, 'fpms-shell-active');
        applyNavMode();
        this.renderer.removeClass(document.body, 'login-page');
        this.renderer.removeClass(document.body, 'fpms-account');
        FarmTime.setZone(this.appSession.tenant?.timeZone);
        FarmTime.setDisplay(this.appSession.tenant?.dateOrder, this.appSession.tenant?.use24HourTime);
        HarvestWeight.setUnit(this.appSession.tenant?.harvestWeightUnit);
        // DEC-135: entries kept on this tablet while offline are sent as soon as the app is open again.
        void this.outbox.flush();

        SignalRAspNetCoreHelper.initSignalR();

        abp.event.on('abp.notifications.received', (userNotification) => {
            abp.notifications.showUiNotifyForUserNotification(userNotification);

            // Desktop notification
            Push.create(BRAND.name, {
                body: userNotification.notification.data.message,
                icon: abp.appPath + 'assets/img/brand/icon-192.png',
                timeout: 6000,
                onClick: function () {
                    window.focus();
                    this.close();
                },
            });
        });

        this._layoutStore.sidebarExpanded.subscribe((value) => {
            this.sidebarExpanded = value;
        });
    }

    toggleSidebar(): void {
        this._layoutStore.setSidebarExpanded(!this.sidebarExpanded);
    }
}
