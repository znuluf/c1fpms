import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FpmsOption } from '@shared/fpms/search-select.component';
import { FPMS_IMPORTS } from '../shared-imports';
import { CredentialDialogComponent } from './credential-dialog.component';
import { PersonEditDialogComponent } from './person-edit-dialog.component';

/**
 * One person's page (DEC-244): personal details, work, highest education, emergency contact, and their licenses and
 * certificates, in tabs (DEC-268). A person who leaves is marked Left and keeps this page; people are never deleted (DEC-35). Their sign-in
 * account, if any, is given, linked or unlinked here (DEC-248), and marking them left can turn it off.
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
                                @if (p.userName && p.accountIsActive) {
                                    <div class="fpms-check">
                                        <input
                                            id="lda"
                                            type="checkbox"
                                            class="fpms-check-input"
                                            name="deactivate"
                                            [(ngModel)]="deactivate" />
                                        <label class="fpms-check-label" for="lda">
                                            Also turn off their sign-in ({{ p.userName }})
                                        </label>
                                    </div>
                                }
                                <p class="fpms-small fpms-muted fpms-no-bottom tw:mt-2">
                                    The page and its records stay.
                                    @if (p.userName && p.accountIsActive && !deactivate) {
                                        {{ p.userName }} can still sign in until the account is turned off under Users.
                                    }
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

                    <!-- DEC-268: the page in tabs, like the batch and fry delivery pages: the person's details, their licenses and
                         certificates, and their sign-in account. The open tab is kept in the address. -->
                    <div class="fpms-tabs no-print" role="tablist" aria-label="Person pages">
                        @for (t of tabs(); track t.id) {
                            <button type="button" role="tab" [attr.aria-selected]="tab() === t.id" (click)="setTab(t.id)">{{ t.label }}</button>
                        }
                    </div>
                    @if (tab() === 'details') {
                        <div class="tw:grid tw:items-start tw:gap-5 tw:lg:grid-cols-2">
                            <div class="fpms-detail-side">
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
                            <div class="fpms-detail-side">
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
                            </div>
                        </div>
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
                    }
                    @if (tab() === 'credentials') {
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
                    }
                    @if (tab() === 'account') {
                        <!-- DEC-248: the account is given, linked and unlinked here, not in the profile form. -->
                        <section class="fpms-panel" aria-labelledby="account-h">
                            <div class="fpms-panel-head">
                                <h2 id="account-h" class="fpms-panel-title">Sign-in account</h2>
                            </div>
                            <div class="fpms-panel-body">
                                @if (p.userName) {
                                    <dl class="fpms-facts fpms-facts-panel">
                                        <div>
                                            <dt>Username</dt>
                                            <dd>{{ p.userName }}</dd>
                                        </div>
                                        <div>
                                            <dt>Role</dt>
                                            <dd>{{ roleLabel(p.roleName) }}</dd>
                                        </div>
                                        <div>
                                            <dt>Sign-in</dt>
                                            <dd>
                                                <fpms-badge
                                                    [text]="p.accountIsActive ? 'Active' : 'Turned off'"
                                                    [tone]="
                                                        p.accountIsActive ? 'success' : 'secondary'
                                                    "></fpms-badge>
                                            </dd>
                                        </div>
                                    </dl>
                                    <div class="fpms-flex fpms-wrap fpms-align-center-items tw:gap-2 tw:mt-3">
                                        @if (can('Farm.Users')) {
                                            <a
                                                class="fpms-button fpms-button-compact fpms-button-outline"
                                                routerLink="/app/farm/users">
                                                Manage under Users
                                            </a>
                                        }
                                        @if (!isMe()) {
                                            <button
                                                type="button"
                                                class="fpms-button fpms-button-compact fpms-button-outline"
                                                (click)="unlink()"
                                                [disabled]="busy()">
                                                Unlink
                                            </button>
                                        }
                                    </div>
                                } @else if (!p.signInRole) {
                                    <!-- DEC-270: only a Farm owner or Farm technician signs in; their role follows the position. -->
                                    <p class="fpms-muted fpms-no-bottom">
                                        <i class="fas fa-info-circle fpms-icon-gap" aria-hidden="true"></i>
                                        {{ p.position ? p.firstName + ' is a ' + p.position + '.' : p.firstName + ' has no position recorded.' }}
                                        Only a Farm owner or Farm technician has a sign-in account. To give one, change the
                                        position with Edit.
                                    </p>
                                } @else {
                                    <p class="fpms-muted tw:mb-3">
                                        No sign-in account. As a {{ p.position }}, {{ p.firstName }} would sign in as a
                                        {{ roleLabel(p.signInRole) }}.
                                    </p>
                                    @if (p.status === 1 && can('Farm.Users')) {
                                        <a
                                            class="fpms-button fpms-button-compact fpms-button-primary"
                                            [routerLink]="['/app/farm/users']"
                                            [queryParams]="{ personId: p.id }">
                                            <i class="fas fa-user-plus fpms-icon-gap" aria-hidden="true"></i>
                                            Give a sign-in account
                                        </a>
                                    }
                                    @if (accountChoices().length) {
                                        <div class="fpms-field tw:mt-3 tw:mb-0">
                                            <label for="lnk">Or link an existing account</label>
                                            <div class="fpms-flex fpms-align-center-items tw:gap-2">
                                                <div class="tw:min-w-0 tw:flex-1">
                                                    <fpms-select
                                                        inputId="lnk"
                                                        name="linkUserId"
                                                        [(ngModel)]="linkUserId"
                                                        placeholder="Choose an account"
                                                        [options]="accountChoices()" />
                                                </div>
                                                <button
                                                    type="button"
                                                    class="fpms-button fpms-button-outline"
                                                    (click)="link()"
                                                    [disabled]="busy() || !linkUserId">
                                                    Link
                                                </button>
                                            </div>
                                            <small class="fpms-help fpms-muted">
                                                {{ roleLabel(p.signInRole) }} accounts not on anyone's profile yet. A
                                                profile made from the account and never filled in is removed.
                                            </small>
                                        </div>
                                    }
                                }
                            </div>
                        </section>
                    }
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
    /** Marking someone left also turns off their sign-in, unless the Owner unticks it (DEC-248). */
    deactivate = true;
    /** Accounts that can be linked here: on no one, or on an untouched placeholder (DEC-248). */
    accounts = signal<any[]>([]);
    linkUserId: number | null = null;

    /** DEC-268: the open tab, kept in the address as ?tab= so a refresh or a shared link opens the same one. */
    tab = signal('details');
    /** DEC-268: the page's tabs, with the number of licenses and certificates. */
    tabs = computed(() => {
        const n = this.d()?.credentials?.length ?? 0;
        return [
            { id: 'details', label: 'Details' },
            { id: 'credentials', label: n ? `Licenses and certificates (${n})` : 'Licenses and certificates' },
            { id: 'account', label: 'Sign-in account' },
        ];
    });

    /** DEC-270: only accounts with the role this person's position gives. */
    accountChoices = computed<FpmsOption[]>(() =>
        this.accounts()
            .filter((a) => a.roleName === this.d()?.signInRole)
            .map((a) => ({
                value: a.id,
                label: `${a.userName} · ${a.fullName || a.userName}${a.isActive ? '' : ', turned off'}`,
                hint: a.personName,
            }))
    );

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
        const wanted = this.route.snapshot.queryParamMap.get('tab');
        if (wanted && this.tabs().some((t) => t.id === wanted)) {
            this.tab.set(wanted);
        }
        void this.load();
    }

    setTab(id: string): void {
        this.tab.set(id);
        this.router.navigate([], { relativeTo: this.route, queryParams: { tab: id }, queryParamsHandling: 'merge', replaceUrl: true });
    }

    async load(): Promise<void> {
        const id = this.route.snapshot.paramMap.get('id');
        const ok = await this.act(async () => {
            const p = await this.api.get<any>('Personnel', 'Get', { id });
            this.d.set(p);
            this.setPageTitle(p?.fullName);
            this.linkUserId = null;
            const accounts = p?.userId ? [] : await this.api.get<any[]>('Personnel', 'GetAccounts').catch(() => []);
            this.accounts.set((accounts ?? []).filter((a) => !a.personId || a.onPlaceholder));
        });
        this.loadError.set(!ok);
    }

    async link(): Promise<void> {
        const p = this.d();
        const a = this.accounts().find((x) => x.id === this.linkUserId);
        if (!a) {
            return;
        }
        const sure = await this.feedback.review({
            title: `Link ${a.userName} to ${p.fullName}?`,
            message: a.personId
                ? `${p.firstName} signs in as ${a.userName} from now on. The profile made for the account, ${a.personName}, is removed; nothing was filled in on it.`
                : `${p.firstName} signs in as ${a.userName} from now on, and sees this profile under My account.`,
            confirmText: 'Link',
        });
        if (
            sure &&
            (await this.act(() => this.api.post('Personnel', 'LinkAccount', { personId: p.id, userId: a.id })))
        ) {
            this.notifySaved(`${a.userName} linked to ${p.fullName}.`);
            await this.load();
        }
    }

    async unlink(): Promise<void> {
        const p = this.d();
        const sure = await this.feedback.review({
            title: `Unlink ${p.userName}?`,
            message: `The account keeps working, but no longer belongs to ${p.fullName}. Link it to the right person next.`,
            confirmText: 'Unlink',
        });
        if (
            sure &&
            (await this.act(() => this.api.post('Personnel', 'LinkAccount', { personId: p.id, userId: null })))
        ) {
            this.notifySaved(`${p.userName} unlinked.`);
            await this.load();
        }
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
        this.deactivate = true;
        this.leaving.set(true);
        setTimeout(() => document.getElementById('lo')?.focus());
    }

    async saveLeave(): Promise<void> {
        const p = this.d();
        const turnOff = !!p.userName && p.accountIsActive && this.deactivate;
        if (
            await this.act(() =>
                this.api.post('Personnel', 'SetStatus', {
                    id: p.id,
                    status: 2,
                    leftOn: this.leftOn,
                    deactivateAccount: turnOff,
                })
            )
        ) {
            this.notifySaved(`${p.firstName} marked as left${turnOff ? ', sign-in turned off' : ''}.`, () =>
                this.undoLeave(turnOff)
            );
            this.leaving.set(false);
            await this.load();
        }
    }

    /**
     * Undo puts the person back to working and, if it was turned off with them, their sign-in too. The person comes first:
     * an account of someone marked Left is not turned on (DEC-272).
     */
    async undoLeave(turnedOff: boolean): Promise<void> {
        const p = this.d();
        if (turnedOff && this.can('Farm.Users')) {
            await this.api.post('Personnel', 'SetStatus', { id: p.id, status: 1 }).catch(() => null);
            await this.api.post('FarmUser', 'SetActive', { id: p.userId, isActive: true }).catch(() => null);
        }
        await this.setActive(true);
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
