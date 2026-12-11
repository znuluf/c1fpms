import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';
import { CredentialDialogComponent } from './credential-dialog.component';
import { PersonEditDialogComponent } from './person-edit-dialog.component';

/**
 * One person's page (DEC-244): personal details, work, highest education, emergency contact, and their licenses and
 * certificates. A person who leaves is marked Left and keeps this page; people are never deleted (DEC-35).
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, PersonEditDialogComponent, CredentialDialogComponent],
    template: `
        <fpms-page-header
            [title]="d()?.fullName ?? 'Person'"
            [subtitle]="subtitle()"
            backLink="/app/farm/people"
            backLabel="People">
            @if (d(); as p) {
                <button
                    type="button"
                    class="fpms-button fpms-button-outline"
                    (click)="editing.set(true)"
                    [disabled]="editing() || leaving()">
                    <i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>
                    Edit
                </button>
                @if (p.status === 1) {
                    <button
                        type="button"
                        class="fpms-button fpms-button-outline"
                        (click)="startLeave()"
                        [disabled]="leaving() || editing() || isMe()"
                        [title]="isMe() ? 'You cannot mark yourself as left.' : ''">
                        Mark as left
                    </button>
                } @else {
                    <button
                        type="button"
                        class="fpms-button fpms-button-outline"
                        (click)="setActive()"
                        [disabled]="busy()">
                        Mark as working again
                    </button>
                }
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (editing() && d(); as p) {
                    <fpms-person-edit-dialog
                        [person]="p"
                        (closed)="editing.set(false)"
                        (saved)="load()"></fpms-person-edit-dialog>
                }
                @if (credentialOpen() && d(); as p) {
                    <fpms-credential-dialog
                        [personId]="p.id"
                        [personName]="p.fullName"
                        [credential]="credential()"
                        (closed)="credentialOpen.set(false)"
                        (saved)="load()"></fpms-credential-dialog>
                }
                @if (loadError() && !d()) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <p>This person could not be loaded. Check your connection and try again.</p>
                        <button
                            type="button"
                            class="fpms-button fpms-button-compact fpms-button-danger"
                            [disabled]="busy()"
                            (click)="load()">
                            Try again
                        </button>
                    </div>
                } @else if (!d()) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @let p = d();
                    @if (leaving()) {
                        <form
                            class="fpms-panel fpms-panel-outline"
                            #lf="ngForm"
                            (ngSubmit)="saveLeave()"
                            novalidate
                            aria-labelledby="leave-h">
                            <div class="fpms-panel-head">
                                <h2 id="leave-h" class="fpms-panel-title">Mark {{ p.firstName }} as left</h2>
                            </div>
                            <div class="fpms-panel-body">
                                <div class="fpms-field tw:max-w-xs">
                                    <label for="lo">
                                        Last day worked
                                        <span class="fpms-danger">*</span>
                                    </label>
                                    <input
                                        id="lo"
                                        type="date"
                                        class="fpms-control"
                                        name="leftOn"
                                        [(ngModel)]="leftOn"
                                        required
                                        [max]="today"
                                        [min]="p.hiredOn || null" />
                                </div>
                                <p class="fpms-small fpms-muted fpms-no-bottom">
                                    The page and its records stay.
                                    {{
                                        p.userName
                                            ? 'The sign-in account ' +
                                              p.userName +
                                              ' is not changed: deactivate it under Users.'
                                            : ''
                                    }}
                                </p>
                            </div>
                            <div class="fpms-panel-foot fpms-flex fpms-wrap fpms-align-center-items tw:gap-2">
                                <button
                                    type="submit"
                                    class="fpms-button fpms-button-primary"
                                    [disabled]="busy() || !lf.form.valid">
                                    Mark as left
                                </button>
                                <button
                                    type="button"
                                    class="fpms-button fpms-button-secondary"
                                    (click)="leaving.set(false)">
                                    Cancel
                                </button>
                            </div>
                        </form>
                    }
                    @if (p.status === 2) {
                        <div class="fpms-alert fpms-alert-info" role="status">
                            <i class="fas fa-info-circle fpms-icon-gap" aria-hidden="true"></i>
                            {{ p.firstName }} left the farm{{ p.leftOn ? ' on ' + (p.leftOn | farmDate) : '' }}. Their
                            licenses and certificates are no longer watched for expiry.
                        </div>
                    }

                    <div class="fpms-detail-grid">
                        <div class="tw:min-w-0">
                            <section class="fpms-panel fpms-table-card" aria-labelledby="creds-h">
                                <div class="fpms-table-card-head">
                                    <h2 id="creds-h" class="fpms-table-card-title">Licenses and certificates</h2>
                                    <p class="fpms-table-card-sub">
                                        The number and dates are optional. Open one to add a photo or PDF of it.
                                    </p>
                                    <div class="fpms-table-card-tools">
                                        <button
                                            type="button"
                                            class="fpms-button fpms-button-compact fpms-button-primary"
                                            (click)="openCredential(null)"
                                            [disabled]="credentialOpen()">
                                            <i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>
                                            Add
                                        </button>
                                    </div>
                                </div>
                                <div class="fpms-table-card-body">
                                    @if (!p.credentials.length) {
                                        <fpms-empty
                                            text="None recorded yet. Add a TESDA certificate, a PRC license, training certificates and the like."
                                            icon="fas fa-id-card"></fpms-empty>
                                    } @else {
                                        <div class="fpms-table-scroll">
                                            <table
                                                class="fpms-data-table fpms-table-compact fpms-no-bottom fpms-table-cards">
                                                <thead>
                                                    <tr>
                                                        <th scope="col">License or certificate</th>
                                                        <th scope="col">Number</th>
                                                        <th scope="col">Issued</th>
                                                        <th scope="col">Expires</th>
                                                        <th scope="col" class="fpms-align-end">
                                                            <span class="fpms-visually-hidden">Actions</span>
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    @for (c of p.credentials; track c.id) {
                                                        <tr>
                                                            <td>
                                                                <strong>{{ c.name }}</strong>
                                                                @if (c.documentCount) {
                                                                    <div class="fpms-small fpms-muted">
                                                                        <i
                                                                            class="fas fa-paperclip fpms-icon-gap"
                                                                            aria-hidden="true"></i>
                                                                        {{
                                                                            c.documentCount === 1
                                                                                ? '1 copy'
                                                                                : c.documentCount + ' copies'
                                                                        }}
                                                                    </div>
                                                                }
                                                            </td>
                                                            <td data-label="Number" class="fpms-break-anywhere">
                                                                @if (c.number) {
                                                                    {{ c.number }}
                                                                } @else {
                                                                    <span class="fpms-none">—</span>
                                                                }
                                                            </td>
                                                            <td data-label="Issued">
                                                                @if (c.issueDate) {
                                                                    <span class="fpms-nowrap">
                                                                        {{ c.issueDate | farmDate }}
                                                                    </span>
                                                                } @else {
                                                                    <span class="fpms-none">—</span>
                                                                }
                                                                @if (c.issuedBy) {
                                                                    <div class="fpms-small fpms-muted">
                                                                        {{ c.issuedBy }}
                                                                    </div>
                                                                }
                                                            </td>
                                                            <td data-label="Expires">
                                                                @if (c.expiryDate) {
                                                                    <span class="fpms-nowrap">
                                                                        {{ c.expiryDate | farmDate }}
                                                                    </span>
                                                                    @if (c.isExpired) {
                                                                        <span class="fpms-block">
                                                                            <fpms-badge
                                                                                text="Expired"
                                                                                tone="danger"></fpms-badge>
                                                                        </span>
                                                                    } @else if (c.isExpiringSoon) {
                                                                        <span class="fpms-block">
                                                                            <fpms-badge
                                                                                text="Expiring soon"
                                                                                tone="warning"></fpms-badge>
                                                                        </span>
                                                                    }
                                                                } @else {
                                                                    <span class="fpms-muted">Does not expire</span>
                                                                }
                                                            </td>
                                                            <td class="fpms-align-end">
                                                                <div class="fpms-actions-stack">
                                                                    <button
                                                                        type="button"
                                                                        class="fpms-button fpms-button-compact fpms-button-outline"
                                                                        (click)="openCredential(c)"
                                                                        [disabled]="credentialOpen()"
                                                                        [attr.aria-label]="'Open ' + c.name">
                                                                        Open
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        class="fpms-button fpms-button-compact fpms-button-outline"
                                                                        (click)="removeCredential(c)"
                                                                        [disabled]="busy()"
                                                                        [attr.aria-label]="'Remove ' + c.name">
                                                                        Remove
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    }
                                                </tbody>
                                            </table>
                                        </div>
                                    }
                                </div>
                            </section>
                            @if (p.notes) {
                                <section class="fpms-panel" aria-labelledby="notes-h">
                                    <div class="fpms-panel-head">
                                        <h2 id="notes-h" class="fpms-panel-title">Notes</h2>
                                    </div>
                                    <div class="fpms-panel-body">
                                        <p class="fpms-no-bottom tw:whitespace-pre-line">{{ p.notes }}</p>
                                    </div>
                                </section>
                            }
                        </div>

                        <aside class="fpms-detail-side">
                            <section class="fpms-panel" aria-labelledby="personal-h">
                                <div class="fpms-panel-head">
                                    <h2 id="personal-h" class="fpms-panel-title">Personal</h2>
                                </div>
                                <div class="fpms-panel-body">
                                    <dl class="fpms-facts fpms-facts-panel">
                                        <div>
                                            <dt>Birthdate</dt>
                                            <dd>
                                                @if (p.birthDate) {
                                                    {{ p.birthDate | farmDate }}
                                                    <span class="fpms-muted">· {{ p.age }} years old</span>
                                                } @else {
                                                    <span class="fpms-none">—</span>
                                                }
                                            </dd>
                                        </div>
                                        <div>
                                            <dt>Sex</dt>
                                            <dd>
                                                @if (p.sex) {
                                                    {{ p.sex | label: L.Sexes }}
                                                } @else {
                                                    <span class="fpms-none">—</span>
                                                }
                                            </dd>
                                        </div>
                                        <div>
                                            <dt>Phone</dt>
                                            <dd>
                                                @if (p.phone) {
                                                    {{ p.phone }}
                                                } @else {
                                                    <span class="fpms-none">—</span>
                                                }
                                            </dd>
                                        </div>
                                        <div>
                                            <dt>Address</dt>
                                            <dd>
                                                @if (p.address) {
                                                    {{ p.address }}
                                                } @else {
                                                    <span class="fpms-none">—</span>
                                                }
                                            </dd>
                                        </div>
                                    </dl>
                                    @if (p.age !== null && p.age < 18) {
                                        <p class="fpms-small fpms-warning-text fpms-no-bottom tw:mt-2">
                                            <i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>
                                            A minor: no hazardous work, such as handling chemicals or night work (RA
                                            9231).
                                        </p>
                                    }
                                </div>
                            </section>
                            <section class="fpms-panel" aria-labelledby="work-h">
                                <div class="fpms-panel-head"><h2 id="work-h" class="fpms-panel-title">Work</h2></div>
                                <div class="fpms-panel-body">
                                    <dl class="fpms-facts fpms-facts-panel">
                                        <div>
                                            <dt>Position</dt>
                                            <dd>
                                                @if (p.position) {
                                                    {{ p.position }}
                                                } @else {
                                                    <span class="fpms-none">—</span>
                                                }
                                            </dd>
                                        </div>
                                        <div>
                                            <dt>Date hired</dt>
                                            <dd>
                                                @if (p.hiredOn) {
                                                    {{ p.hiredOn | farmDate }}
                                                } @else {
                                                    <span class="fpms-none">—</span>
                                                }
                                            </dd>
                                        </div>
                                        <div>
                                            <dt>Status</dt>
                                            <dd>
                                                <fpms-badge
                                                    [text]="p.status === 1 ? 'Working' : 'Left'"
                                                    [tone]="p.status === 1 ? 'success' : 'secondary'"></fpms-badge>
                                            </dd>
                                        </div>
                                        <div>
                                            <dt>Sign-in account</dt>
                                            <dd>
                                                @if (p.userName) {
                                                    {{ p.userName }}
                                                    <span class="fpms-muted">
                                                        · {{ roleLabel(p.roleName)
                                                        }}{{ p.accountIsActive ? '' : ', inactive' }}
                                                    </span>
                                                } @else {
                                                    <span class="fpms-muted">No account</span>
                                                }
                                            </dd>
                                        </div>
                                    </dl>
                                </div>
                            </section>
                            <section class="fpms-panel" aria-labelledby="edu-h">
                                <div class="fpms-panel-head">
                                    <h2 id="edu-h" class="fpms-panel-title">Highest education</h2>
                                </div>
                                <div class="fpms-panel-body">
                                    <dl class="fpms-facts fpms-facts-panel">
                                        <div>
                                            <dt>Level</dt>
                                            <dd>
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
                                            </dd>
                                        </div>
                                        @if (p.educationLevel && p.educationLevel !== 1) {
                                            <div>
                                                <dt>School</dt>
                                                <dd>
                                                    @if (p.school) {
                                                        {{ p.school }}
                                                    } @else {
                                                        <span class="fpms-none">—</span>
                                                    }
                                                </dd>
                                            </div>
                                            <div>
                                                <dt>Course or strand</dt>
                                                <dd>
                                                    @if (p.course) {
                                                        {{ p.course }}
                                                    } @else {
                                                        <span class="fpms-none">—</span>
                                                    }
                                                </dd>
                                            </div>
                                            <div>
                                                <dt>Year finished</dt>
                                                <dd>
                                                    @if (p.yearFinished) {
                                                        {{ p.yearFinished }}
                                                    } @else {
                                                        <span class="fpms-none">—</span>
                                                    }
                                                </dd>
                                            </div>
                                        }
                                    </dl>
                                </div>
                            </section>
                            <section class="fpms-panel" aria-labelledby="emergency-h">
                                <div class="fpms-panel-head">
                                    <h2 id="emergency-h" class="fpms-panel-title">Emergency contact</h2>
                                </div>
                                <div class="fpms-panel-body">
                                    @if (p.emergencyName || p.emergencyPhone) {
                                        <dl class="fpms-facts fpms-facts-panel">
                                            <div>
                                                <dt>Name</dt>
                                                <dd>
                                                    {{ p.emergencyName || '—' }}
                                                    @if (p.emergencyRelationship) {
                                                        <span class="fpms-muted">· {{ p.emergencyRelationship }}</span>
                                                    }
                                                </dd>
                                            </div>
                                            <div>
                                                <dt>Phone</dt>
                                                <dd>
                                                    @if (p.emergencyPhone) {
                                                        {{ p.emergencyPhone }}
                                                    } @else {
                                                        <span class="fpms-none">—</span>
                                                    }
                                                </dd>
                                            </div>
                                        </dl>
                                    } @else {
                                        <p class="fpms-muted fpms-no-bottom">None recorded.</p>
                                    }
                                </div>
                            </section>
                            <p class="fpms-small fpms-muted">
                                Added {{ p.creationTime | farmDate }}{{ p.recordedBy ? ' by ' + p.recordedBy : ''
                                }}{{
                                    p.lastModificationTime
                                        ? '; changed ' +
                                          (p.lastModificationTime | farmDate) +
                                          (p.lastModifiedBy ? ' by ' + p.lastModifiedBy : '')
                                        : ''
                                }}.
                            </p>
                        </aside>
                    </div>
                }
            </div>
        </section>
    `,
})
export class PersonDetailComponent extends FpmsPage implements OnInit {
    d = signal<any>(null);
    loadError = signal(false);
    editing = signal(false);
    leaving = signal(false);
    credentialOpen = signal(false);
    credential = signal<any | null>(null);
    leftOn = '';

    subtitle = computed(() => {
        const p = this.d();
        if (!p) {
            return '';
        }
        return [p.position, p.status === 2 ? 'Left' : null, p.phone].filter(Boolean).join(' · ');
    });

    roleLabel(name: string | null): string {
        return this.L.FARM_ROLES.find((r) => r.value === name)?.label ?? name ?? 'no role';
    }

    isMe(): boolean {
        const p = this.d();
        return !!p?.userId && p.userId === this.session.userId;
    }

    ngOnInit(): void {
        void this.load();
    }

    async load(): Promise<void> {
        const id = this.route.snapshot.paramMap.get('id');
        const ok = await this.act(async () => {
            const p = await this.api.get<any>('Personnel', 'Get', { id });
            this.d.set(p);
            this.setPageTitle(p?.fullName);
        });
        this.loadError.set(!ok);
    }

    openCredential(c: any | null): void {
        this.credential.set(c);
        this.credentialOpen.set(true);
    }

    async removeCredential(c: any): Promise<void> {
        const sure = await this.feedback.review({
            title: `Remove ${c.name}?`,
            message: 'Remove it only if it was entered by mistake. The activity log keeps a record of it.',
            confirmText: 'Remove',
            danger: true,
        });
        if (sure && (await this.act(() => this.api.delete('Personnel', 'RemoveCredential', { id: c.id })))) {
            this.notifySaved(`${c.name} removed.`);
            await this.load();
        }
    }

    startLeave(): void {
        this.leftOn = this.today;
        this.leaving.set(true);
        setTimeout(() => document.getElementById('lo')?.focus());
    }

    async saveLeave(): Promise<void> {
        const p = this.d();
        if (
            await this.act(() => this.api.post('Personnel', 'SetStatus', { id: p.id, status: 2, leftOn: this.leftOn }))
        ) {
            this.notifySaved(`${p.firstName} marked as left.`, () => this.setActive(true));
            this.leaving.set(false);
            await this.load();
        }
    }

    async setActive(undoing = false): Promise<void> {
        const p = this.d();
        if (await this.act(() => this.api.post('Personnel', 'SetStatus', { id: p.id, status: 1 }))) {
            if (!undoing) {
                this.notifySaved(`${p.firstName} marked as working again.`);
            }
            await this.load();
        }
    }
}
