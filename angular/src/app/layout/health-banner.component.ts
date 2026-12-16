import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PermissionCheckerService } from 'abp-ng2-module';
import { FpmsApiService } from '@shared/fpms/api.service';

/** Raised by the health page after an alert switch changes (DEC-274), so the banner does not wait for its next check. */
export const HEALTH_SETTINGS_CHANGED = 'fpms.healthSettingsChanged';

/**
 * Banner for Owners and the System Administrator when a backup has stopped, storage is low or the HTTPS certificate is about to expire
 * (AC-26). Owners see one short sentence naming what needs attention, unless the System Administrator turned alerts for Farm
 * Owners off (DEC-274); the System Administrator sees each alert and a link to the health page.
 */
@Component({
    selector: 'fpms-health-banner',
    standalone: true,
    imports: [RouterLink],
    template: `
        @if (banner(); as b) {
            @if (dismissed() !== b.message) {
                <div class="alert alert-danger fpms-health-banner mb-0 rounded-0 no-print" role="alert">
                    <div class="fpms-health-banner-row">
                        <strong class="fpms-health-banner-message">
                            <i class="fas fa-exclamation-triangle mr-2" aria-hidden="true"></i>
                            {{ b.message }}
                        </strong>
                        @if (isAdmin) {
                            <a routerLink="/app/system/health" class="alert-link">Open system health</a>
                            @if (b.details.length) {
                                <button type="button" class="fpms-button-link" [attr.aria-expanded]="showDetails()" (click)="showDetails.set(!showDetails())">
                                    {{ showDetails() ? 'Hide details' : 'Show details' }}
                                </button>
                            }
                        }
                        <button type="button" class="fpms-button fpms-button-danger fpms-button-compact ml-auto" (click)="dismiss(b.message)">Dismiss</button>
                    </div>
                    @if (isAdmin && showDetails()) {
                        <ul class="mb-0 mt-1 pl-4">
                            @for (d of b.details; track $index) {
                                <li>{{ d }}</li>
                            }
                        </ul>
                    }
                </div>
            }
        }
    `,
})
export class HealthBannerComponent implements OnInit, OnDestroy {
    private api = inject(FpmsApiService);
    private permissions = inject(PermissionCheckerService);
    private timer: ReturnType<typeof setInterval> | undefined;
    private readonly onSettingsChanged = (): void => {
        this.load();
    };

    banner = signal<{ message: string; details: string[] } | null>(null);
    showDetails = signal(false);
    /** The message the person dismissed in this browser session; a different alert shows again. */
    dismissed = signal<string | null>(this.readDismissed());

    dismiss(message: string): void {
        this.dismissed.set(message);
        try {
            sessionStorage.setItem('fpms.healthBannerDismissed', message);
        } catch {
            // storage can be unavailable; the banner is then hidden until the page reloads
        }
    }

    private readDismissed(): string | null {
        try {
            return sessionStorage.getItem('fpms.healthBannerDismissed');
        } catch {
            return null;
        }
    }

    get isAdmin(): boolean {
        return this.permissions.isGranted('System.Health');
    }

    ngOnInit(): void {
        if (!this.isAdmin && !this.permissions.isGranted('Farm.Dashboard.Full')) {
            return;
        }
        this.load();
        this.timer = setInterval(() => this.load(), 5 * 60 * 1000);
        abp.event.on(HEALTH_SETTINGS_CHANGED, this.onSettingsChanged);
    }

    ngOnDestroy(): void {
        clearInterval(this.timer);
        abp.event.off(HEALTH_SETTINGS_CHANGED, this.onSettingsChanged);
    }

    private async load(): Promise<void> {
        try {
            const r = await this.api.get<{ needsAttention: boolean; message: string; details: string[] }>('HealthBanner', 'Get');
            this.banner.set(r?.needsAttention ? { message: r.message, details: r.details ?? [] } : null);
        } catch {
            // The banner is a courtesy: a failed check must never get in the way of the page.
            this.banner.set(null);
        }
    }
}
