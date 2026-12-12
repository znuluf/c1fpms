import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, computed, signal } from '@angular/core';
import { FpmsOption } from '@shared/fpms/search-select.component';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { PHONE_MESSAGE, tidyPhone } from '@shared/fpms/phone';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * Adds or edits a person's profile (DEC-244): name, personal details, work, highest education and emergency contact.
 * Used on the People list (new) and on the person's page (edit), in place. The sign-in account is set on the person's
 * page, not here (DEC-248).
 */
@Component({
    selector: 'fpms-person-edit-dialog',
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <div class="fpms-dialog-backdrop">
            <div class="fpms-dialog" role="dialog" aria-modal="true" aria-labelledby="person-dialog-title">
                <div class="fpms-dialog-body fpms-space-0">
                    <form
                        class="fpms-panel fpms-panel-outline fpms-panel-primary"
                        #f="ngForm"
                        (ngSubmit)="save()"
                        fpmsReview="person"
                        [fpmsReviewNew]="!form.id"
                        novalidate>
                        <div class="fpms-panel-head">
                            <h3 id="person-dialog-title" class="fpms-panel-title">
                                {{ form.id ? 'Edit ' + (person?.fullName ?? 'person') : 'Add a person' }}
                            </h3>
                        </div>
                        <div class="fpms-panel-body">
                            <h4 class="fpms-section-h">Name</h4>
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-4">
                                    <label for="pfn">
                                        First name
                                        <span class="fpms-danger">*</span>
                                    </label>
                                    <input
                                        id="pfn"
                                        class="fpms-control"
                                        name="firstName"
                                        [(ngModel)]="form.firstName"
                                        required
                                        maxlength="64"
                                        autocomplete="off" />
                                </div>
                                <div class="fpms-field fpms-col-md-3">
                                    <label for="pmn">Middle name</label>
                                    <input
                                        id="pmn"
                                        class="fpms-control"
                                        name="middleName"
                                        [(ngModel)]="form.middleName"
                                        maxlength="64"
                                        autocomplete="off" />
                                </div>
                                <div class="fpms-field fpms-col-md-3">
                                    <label for="pln">
                                        Last name
                                        <span class="fpms-danger">*</span>
                                    </label>
                                    <input
                                        id="pln"
                                        class="fpms-control"
                                        name="lastName"
                                        [(ngModel)]="form.lastName"
                                        required
                                        maxlength="64"
                                        autocomplete="off" />
                                </div>
                                <div class="fpms-field fpms-col-md-2">
                                    <label for="psx">Suffix</label>
                                    <input
                                        id="psx"
                                        class="fpms-control"
                                        name="suffix"
                                        [(ngModel)]="form.suffix"
                                        maxlength="10"
                                        placeholder="Jr."
                                        autocomplete="off" />
                                </div>
                            </div>

                            <h4 class="fpms-section-h">Personal</h4>
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-4">
                                    <label for="pbd">Birthdate</label>
                                    <input
                                        id="pbd"
                                        type="date"
                                        class="fpms-control"
                                        name="birthDate"
                                        [(ngModel)]="form.birthDate"
                                        [max]="today"
                                        aria-describedby="pbd-h" />
                                    <small
                                        id="pbd-h"
                                        class="fpms-help"
                                        [class.fpms-muted]="!(age() !== null && age()! < 18)"
                                        [class.fpms-warning-text]="age() !== null && age()! < 18">
                                        @if (age() === null) {
                                            Used for the age shown on the profile.
                                        } @else if (age()! < 15) {
                                            <i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i>
                                            {{ age() }} years old. Children below 15 cannot be employed (RA 9231).
                                        } @else if (age()! < 18) {
                                            <i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>
                                            {{ age() }} years old: a minor may not do hazardous work.
                                        } @else {
                                            {{ age() }} years old.
                                        }
                                    </small>
                                </div>
                                <div class="fpms-field fpms-col-md-4">
                                    <label for="psex">Sex</label>
                                    <fpms-select
                                        inputId="psex"
                                        name="sex"
                                        [(ngModel)]="form.sex"
                                        placeholder="Not recorded"
                                        [options]="
                                            Options.sex
                                                | options
                                                    : 'label'
                                                    : { value: 'value', lead: [{ value: null, label: 'Not recorded' }] }
                                        " />
                                </div>
                                <div class="fpms-field fpms-col-md-4">
                                    <label for="pph">Phone</label>
                                    <input
                                        id="pph"
                                        fpmsPhone
                                        class="fpms-control"
                                        [class.is-invalid]="ph.invalid && ph.touched"
                                        name="phone"
                                        [(ngModel)]="form.phone"
                                        #ph="ngModel"
                                        placeholder="0917 123 4567"
                                        aria-describedby="pph-h" />
                                    @if (ph.invalid && ph.touched) {
                                        <small id="pph-h" class="fpms-help fpms-danger">{{ PHONE_MESSAGE }}</small>
                                    }
                                </div>
                            </div>
                            <div class="fpms-field">
                                <label for="pad">Address</label>
                                <input
                                    id="pad"
                                    class="fpms-control"
                                    name="address"
                                    [(ngModel)]="form.address"
                                    maxlength="250"
                                    placeholder="Purok, barangay, town" />
                            </div>

                            <h4 class="fpms-section-h">Work</h4>
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="ppos">Position</label>
                                    <!-- DEC-272: a list, so the two positions that sign in are spelled one way; Other… types a new one. -->
                                    <fpms-select
                                        inputId="ppos"
                                        name="positionChoice"
                                        [(ngModel)]="positionChoice"
                                        (ngModelChange)="onPosition($event)"
                                        placeholder="Choose a position"
                                        describedBy="ppos-h"
                                        [options]="positionOptions()"
                                        [disabled]="!!person?.userId" />
                                    @if (positionChoice === OTHER) {
                                        <input
                                            id="ppos-other"
                                            class="fpms-control tw:mt-2"
                                            name="position"
                                            [(ngModel)]="form.position"
                                            maxlength="80"
                                            required
                                            placeholder="Type the position, e.g. Feeder"
                                            aria-label="New position"
                                            autocomplete="off"
                                            [attr.aria-describedby]="'ppos-h'" />
                                    }
                                    <!-- DEC-270: only a Farm owner or Farm technician signs in, and the position follows their account's role. -->
                                    <small id="ppos-h" class="fpms-help fpms-muted">
                                        @if (person?.userId) {
                                            Follows their sign-in role. Change it under Users.
                                        } @else {
                                            Only a Farm owner or Farm technician can have a sign-in account.
                                        }
                                    </small>
                                </div>
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="phd">Date hired</label>
                                    <input
                                        id="phd"
                                        type="date"
                                        class="fpms-control"
                                        name="hiredOn"
                                        [(ngModel)]="form.hiredOn"
                                        [max]="today" />
                                </div>
                            </div>
                            <h4 class="fpms-section-h">Highest education</h4>
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="pedu">Level</label>
                                    <fpms-select
                                        inputId="pedu"
                                        name="educationLevel"
                                        [(ngModel)]="form.educationLevel"
                                        placeholder="Not recorded"
                                        [options]="
                                            Options.educationLevel
                                                | options
                                                    : 'label'
                                                    : { value: 'value', lead: [{ value: null, label: 'Not recorded' }] }
                                        " />
                                </div>
                                @if (schooled) {
                                    <div class="fpms-field fpms-col-md-6">
                                        <label for="pyr">Year finished</label>
                                        <input
                                            id="pyr"
                                            type="number"
                                            class="fpms-control"
                                            name="yearFinished"
                                            [(ngModel)]="form.yearFinished"
                                            min="1940"
                                            [max]="thisYear"
                                            step="1"
                                            [disabled]="form.didNotFinish"
                                            placeholder="e.g. 2015" />
                                    </div>
                                }
                            </div>
                            @if (schooled) {
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-6">
                                        <label for="psch">School</label>
                                        <input
                                            id="psch"
                                            class="fpms-control"
                                            name="school"
                                            [(ngModel)]="form.school"
                                            maxlength="150" />
                                    </div>
                                    <div class="fpms-field fpms-col-md-6">
                                        <label for="pcrs">Course or strand</label>
                                        <input
                                            id="pcrs"
                                            class="fpms-control"
                                            name="course"
                                            [(ngModel)]="form.course"
                                            maxlength="120"
                                            placeholder="e.g. BS Fisheries" />
                                    </div>
                                </div>
                                <div class="fpms-check">
                                    <input
                                        id="pdnf"
                                        type="checkbox"
                                        class="fpms-check-input"
                                        name="didNotFinish"
                                        [(ngModel)]="form.didNotFinish" />
                                    <label class="fpms-check-label" for="pdnf">Did not finish this level</label>
                                </div>
                            }

                            <h4 class="fpms-section-h">Emergency contact</h4>
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-5">
                                    <label for="pen">Name</label>
                                    <input
                                        id="pen"
                                        class="fpms-control"
                                        name="emergencyName"
                                        [(ngModel)]="form.emergencyName"
                                        maxlength="128"
                                        autocomplete="off" />
                                </div>
                                <div class="fpms-field fpms-col-md-3">
                                    <label for="per">Relationship</label>
                                    <input
                                        id="per"
                                        class="fpms-control"
                                        name="emergencyRelationship"
                                        [(ngModel)]="form.emergencyRelationship"
                                        maxlength="40"
                                        placeholder="e.g. Spouse" />
                                </div>
                                <div class="fpms-field fpms-col-md-4">
                                    <label for="pep">Phone</label>
                                    <input
                                        id="pep"
                                        fpmsPhone
                                        class="fpms-control"
                                        [class.is-invalid]="ep.invalid && ep.touched"
                                        name="emergencyPhone"
                                        [(ngModel)]="form.emergencyPhone"
                                        #ep="ngModel"
                                        placeholder="0917 123 4567" />
                                    @if (ep.invalid && ep.touched) {
                                        <small class="fpms-help fpms-danger">{{ PHONE_MESSAGE }}</small>
                                    }
                                </div>
                            </div>

                            <div class="fpms-field">
                                <label for="pnt">Notes</label>
                                <textarea
                                    id="pnt"
                                    class="fpms-control"
                                    rows="2"
                                    name="notes"
                                    [(ngModel)]="form.notes"
                                    maxlength="1000"></textarea>
                            </div>
                        </div>
                        <div class="fpms-panel-foot fpms-flex fpms-wrap fpms-align-center-items tw:gap-2">
                            <button
                                type="submit"
                                class="fpms-button fpms-button-primary"
                                [disabled]="busy() || !f.form.valid || (age() !== null && age()! < 15)">
                                Save
                            </button>
                            <button type="button" class="fpms-button fpms-button-secondary" (click)="closed.emit()">
                                Cancel
                            </button>
                            <fpms-form-hint [form]="f"></fpms-form-hint>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    `,
})
export class PersonEditDialogComponent extends FpmsPage implements OnChanges {
    /** The person to edit (a PersonDto), or null to add one. */
    @Input() person: any | null = null;
    @Output() closed = new EventEmitter<void>();
    /** The saved person's id. */
    @Output() saved = new EventEmitter<string>();

    readonly PHONE_MESSAGE = PHONE_MESSAGE;
    readonly thisYear = Number(this.today.slice(0, 4));
    form: any = this.blank();
    positions = signal<string[]>([]);
    /** The position chosen in the list, or OTHER while a new one is typed. */
    positionChoice: string | null = null;
    readonly OTHER = '__other';

    /** The two positions that sign in first (DEC-270), then the farm's others, then Other… (DEC-272). */
    readonly positionOptions = computed<FpmsOption[]>(() => {
        const signsIn = 'Can have a sign-in account';
        return [
            ...this.positions().map((p, i) => ({ value: p, label: p, group: i < 2 ? signsIn : 'Other positions' })),
            { value: this.OTHER, label: 'Other…', group: 'Other positions' },
        ];
    });

    get schooled(): boolean {
        return !!this.form.educationLevel && this.form.educationLevel !== 1;
    }

    /** Age today from the birthdate typed, or null. */
    age(): number | null {
        const b: string = this.form.birthDate;
        if (!b || !/^\d{4}-\d{2}-\d{2}$/.test(b)) {
            return null;
        }
        const [y, m, d] = b.split('-').map(Number);
        const [ty, tm, td] = this.today.split('-').map(Number);
        return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('person' in changes) {
            const p = this.person;
            this.form = p
                ? { ...p, phone: tidyPhone(p.phone), emergencyPhone: tidyPhone(p.emergencyPhone) }
                : this.blank();
            void this.loadChoices();
        }
    }

    onPosition(choice: string | null): void {
        this.form.position = choice === this.OTHER ? '' : choice;
        if (choice === this.OTHER) {
            setTimeout(() => document.getElementById('ppos-other')?.focus());
        }
    }

    async save(): Promise<void> {
        const f = this.form;
        const body = {
            ...f,
            birthDate: f.birthDate || null,
            hiredOn: f.hiredOn || null,
            yearFinished: this.schooled && !f.didNotFinish && f.yearFinished ? Number(f.yearFinished) : null,
        };
        let id: string | null = null;
        let warnings: any[] = [];
        const ok = await this.act(async () => {
            const result = await this.api.post<any>('Personnel', 'Save', body);
            id = result.id;
            warnings = result.warnings ?? [];
        });
        if (ok && id) {
            this.notifySaved(f.id ? 'Profile saved.' : `${f.firstName} ${f.lastName} added.`);
            this.showWarnings(warnings);
            this.saved.emit(id);
            this.closed.emit();
        }
    }

    private blank(): any {
        return {
            id: null,
            firstName: '',
            lastName: '',
            sex: null,
            educationLevel: null,
            didNotFinish: false,
        };
    }

    private async loadChoices(): Promise<void> {
        const list = (await this.api.get<string[]>('Personnel', 'GetPositions')) ?? [];
        // The stored position picks its list entry, ignoring case; one not on the list shows as Other… with its text.
        const current = (this.form.position ?? '').trim();
        const match = list.find((p) => p.toLowerCase() === current.toLowerCase());
        this.positionChoice = match ?? (current ? this.OTHER : null);
        if (match) {
            this.form.position = match;
        }
        this.positions.set(list);
    }
}
