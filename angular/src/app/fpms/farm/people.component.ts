import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { ClientListFilter } from '@shared/fpms/client-list';
import { FPMS_IMPORTS } from '../shared-imports';
import { PersonEditDialogComponent } from './person-edit-dialog.component';

/** People (DEC-244): everyone working on the farm, with or without a sign-in account. Each person has their own page. */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, PersonEditDialogComponent],
    template: `
        <fpms-page-header
            title="People"
            subtitle="Everyone working on the farm, with their education and their licenses and certificates.">
            <button
                type="button"
                class="fpms-button fpms-button-primary"
                (click)="adding.set(true)"
                [disabled]="adding()">
                <i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>
                Add a person
            </button>
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (adding()) {
                    <fpms-person-edit-dialog
                        [person]="null"
                        (closed)="adding.set(false)"
                        (saved)="opened($event)"></fpms-person-edit-dialog>
                }
                @if (list(); as rows) {
                    @if (status() === 1) {
                        <div class="fpms-stat-strip" aria-label="People summary">
                            <div class="fpms-stat-card">
                                <div class="fpms-stat-head">
                                    <span class="fpms-stat-label">Working now</span>
                                    <span class="fpms-stat-icon is-blue">
                                        <i class="fas fa-users" aria-hidden="true"></i>
                                    </span>
                                </div>
                                <div class="fpms-stat-value">{{ rows.length | num: 0 }}</div>
                                <div class="fpms-stat-sub">{{ summary().withAccount | num: 0 }} sign in to the app</div>
                            </div>
                            <div class="fpms-stat-card">
                                <div class="fpms-stat-head">
                                    <span class="fpms-stat-label">With a license or certificate</span>
                                    <span class="fpms-stat-icon is-green">
                                        <i class="fas fa-id-card" aria-hidden="true"></i>
                                    </span>
                                </div>
                                <div class="fpms-stat-value">{{ summary().credentialed | num: 0 }}</div>
                                <div class="fpms-stat-sub">Of {{ rows.length | num: 0 }} working now</div>
                            </div>
                            <div class="fpms-stat-card">
                                <div class="fpms-stat-head">
                                    <span class="fpms-stat-label">To renew</span>
                                    <span class="fpms-stat-icon" [class.is-red]="summary().toRenew > 0">
                                        <i class="fas fa-calendar-times" aria-hidden="true"></i>
                                    </span>
                                </div>
                                <div class="fpms-stat-value">{{ summary().toRenew | num: 0 }}</div>
                                <div class="fpms-stat-sub">People with one expired or expiring soon</div>
                            </div>
                            <div class="fpms-stat-card">
                                <div class="fpms-stat-head">
                                    <span class="fpms-stat-label">Under 18</span>
                                    <span class="fpms-stat-icon" [class.is-orange]="summary().minors > 0">
                                        <i class="fas fa-child" aria-hidden="true"></i>
                                    </span>
                                </div>
                                <div class="fpms-stat-value">{{ summary().minors | num: 0 }}</div>
                                <div class="fpms-stat-sub">No hazardous work for minors (RA 9231)</div>
                            </div>
                        </div>
                    }
                }
                <section class="fpms-panel fpms-table-card" aria-labelledby="people-h">
                    <div class="fpms-table-card-head">
                        <h2 id="people-h" class="fpms-table-card-title">
                            {{ status() === 1 ? 'Working now' : 'No longer working' }}
                        </h2>
                        <p class="fpms-table-card-sub">Select a person to open their page.</p>
                        <div class="fpms-table-card-tools">
                            <fpms-select
                                class="fpms-width-auto"
                                ariaLabel="Show"
                                [compact]="true"
                                [ngModel]="status()"
                                (ngModelChange)="setStatus($event)"
                                [options]="statusOptions" />
                            <fpms-list-toolbar
                                placeholder="Search by name, position or phone"
                                [search]="f.search()"
                                [resultText]="f.resultText()"
                                [chips]="f.chips()"
                                [chip]="f.chip()"
                                (searchChange)="f.search.set($event)"
                                (chipChange)="f.chip.set($event)"></fpms-list-toolbar>
                        </div>
                    </div>
                    <div class="fpms-table-card-body">
                        @if (loadError() && !list()) {
                            <div class="fpms-alert fpms-alert-danger" role="alert">
                                <p>The list could not be loaded. Check your connection and try again.</p>
                                <button
                                    type="button"
                                    class="fpms-button fpms-button-compact fpms-button-danger"
                                    [disabled]="busy()"
                                    (click)="load()">
                                    Try again
                                </button>
                            </div>
                        } @else if (!list()) {
                            <fpms-loading></fpms-loading>
                        } @else if (f.noMatch()) {
                            <fpms-empty
                                text="No one matches. Clear the search or the filter."
                                icon="fas fa-users"></fpms-empty>
                        } @else if (!list()!.length) {
                            <fpms-empty
                                [text]="
                                    status() === 1
                                        ? 'No one recorded yet. Add the people working on the farm.'
                                        : 'No one has been marked as left.'
                                "
                                icon="fas fa-users"></fpms-empty>
                        } @else {
                            <div class="fpms-table-scroll">
                                <table class="fpms-data-table fpms-table-hover fpms-no-bottom fpms-table-cards">
                                    <thead>
                                        <tr>
                                            <th scope="col">Name · position</th>
                                            <th scope="col">Phone</th>
                                            <th scope="col" class="fpms-align-end">Age</th>
                                            <th scope="col">Highest education</th>
                                            <th scope="col">Licenses and certificates</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        @for (p of f.visible(); track p.id) {
                                            <tr
                                                [fpmsRowNavigation]="['/app/farm/people', p.id]"
                                                [fpmsRowNavigationLabel]="'Open ' + p.fullName">
                                                <td>
                                                    <a [routerLink]="['/app/farm/people', p.id]">
                                                        <strong>{{ p.fullName }}</strong>
                                                    </a>
                                                    <div class="fpms-muted">
                                                        {{ p.position || 'No position recorded' }}
                                                    </div>
                                                    @if (p.userName) {
                                                        <div class="fpms-small fpms-muted">
                                                            <i
                                                                class="fas fa-user-circle fpms-icon-gap"
                                                                aria-hidden="true"></i>
                                                            Signs in as {{ p.userName }}
                                                        </div>
                                                    } @else {
                                                        <div class="fpms-small fpms-muted">No sign-in</div>
                                                    }
                                                </td>
                                                <td data-label="Phone" class="fpms-nowrap">
                                                    @if (p.phone) {
                                                        {{ p.phone }}
                                                    } @else {
                                                        <span class="fpms-none">—</span>
                                                    }
                                                </td>
                                                <td data-label="Age" class="fpms-align-end">
                                                    @if (p.age !== null && p.age !== undefined) {
                                                        {{ p.age }}
                                                    } @else {
                                                        <span class="fpms-none">—</span>
                                                    }
                                                </td>
                                                <td data-label="Highest education">
                                                    @if (p.educationLevel) {
                                                        <span>
                                                            {{
                                                                (p.educationLevel | label: L.EducationLevels) +
                                                                    (p.didNotFinish ? ', not finished' : '')
                                                            }}
                                                        </span>
                                                    } @else {
                                                        <span class="fpms-none">—</span>
                                                    }
                                                </td>
                                                <td data-label="Licenses and certificates">
                                                    <span class="fpms-nowrap">
                                                        {{
                                                            p.credentialCount === 0
                                                                ? 'None'
                                                                : p.credentialCount === 1
                                                                  ? '1 recorded'
                                                                  : p.credentialCount + ' recorded'
                                                        }}
                                                    </span>
                                                    @if (p.hasExpired) {
                                                        <span class="fpms-block">
                                                            <fpms-badge text="Expired" tone="danger"></fpms-badge>
                                                        </span>
                                                    } @else if (p.hasExpiringSoon) {
                                                        <span class="fpms-block">
                                                            <fpms-badge
                                                                [text]="'Expires ' + (p.nextExpiry | farmDate)"
                                                                tone="warning"></fpms-badge>
                                                        </span>
                                                    }
                                                </td>
                                            </tr>
                                        }
                                    </tbody>
                                </table>
                            </div>
                        }
                    </div>
                </section>
            </div>
        </section>
    `,
})
export class PeopleComponent extends FpmsPage implements OnInit {
    list = signal<any[] | null>(null);
    loadError = signal(false);
    adding = signal(false);
    /** 1 working now, 2 left. */
    status = signal(1);
    readonly statusOptions = [
        { value: 1, label: 'Working now' },
        { value: 2, label: 'No longer working' },
    ];

    f = new ClientListFilter<any>(
        () => this.list(),
        (p) => [p.fullName, p.position, p.phone, p.userName],
        (p) => (p.hasExpired || p.hasExpiringSoon ? 'renew' : p.credentialCount ? 'ok' : 'none'),
        [
            { value: 'renew', label: 'To renew' },
            { value: 'none', label: 'No license or certificate' },
        ],
        'Everyone',
        ['person', 'people']
    );

    summary = computed(() => {
        const rows = this.list() ?? [];
        return {
            withAccount: rows.filter((p) => !!p.userName).length,
            credentialed: rows.filter((p) => p.credentialCount > 0).length,
            toRenew: rows.filter((p) => p.hasExpired || p.hasExpiringSoon).length,
            minors: rows.filter((p) => p.age !== null && p.age !== undefined && p.age < 18).length,
        };
    });

    ngOnInit(): void {
        if (this.query('status') === 'left') {
            this.status.set(2);
        }
        void this.load();
    }

    setStatus(value: number): void {
        this.status.set(value);
        this.list.set(null);
        void this.load();
    }

    async load(): Promise<void> {
        this.loadError.set(false);
        const ok = await this.act(async () =>
            this.list.set(await this.api.get<any[]>('Personnel', 'GetAll', { status: this.status() }))
        );
        this.loadError.set(!ok);
    }

    opened(id: string): void {
        void this.router.navigate(['/app/farm/people', id]);
    }
}
