import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';
import { signOutLocally } from '@shared/fpms/session';
import { PHONE_MESSAGE, tidyPhone } from '@shared/fpms/phone';

import { ReviewMode, saveReviewMode, savedReviewMode } from '@shared/fpms/feedback';

/** Own profile and password, for every signed-in user. */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header [narrow]="true" title="My account" subtitle="Your own sign-in details."></fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner fpms-narrow">
                <div class="fpms-grid-row">
                    <div class="fpms-col-lg-6">
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Profile</h3></div>
                            @if (!p) {
                                <fpms-loading></fpms-loading>
                            } @else {
                                <form #pf="ngForm" (ngSubmit)="saveProfile()" fpmsReview="profile" novalidate>
                                    <div class="fpms-panel-body">
                                        <div class="fpms-field">
                                            <label for="un">Username</label>
                                            <input id="un" class="fpms-control" [value]="p.userName" disabled />
                                        </div>
                                        <div class="fpms-grid-row">
                                            <div class="fpms-field fpms-col-6">
                                                <label for="n">First name</label>
                                                <input id="n" class="fpms-control" name="name" [(ngModel)]="p.name" required maxlength="64" />
                                            </div>
                                            <div class="fpms-field fpms-col-6">
                                                <label for="s">Surname</label>
                                                <input id="s" class="fpms-control" name="surname" [(ngModel)]="p.surname" required maxlength="64" />
                                            </div>
                                        </div>
                                        <div class="fpms-field">
                                            <label for="e">Email</label>
                                            <input id="e" type="email" email class="fpms-control" name="emailAddress" [(ngModel)]="p.emailAddress" required maxlength="256" />
                                        </div>
                                    </div>
                                    <div class="fpms-panel-foot">
                                        <button class="fpms-button fpms-button-primary" type="submit" [disabled]="busy() || !pf.form.valid">Save profile</button>
                                        <fpms-form-hint [form]="pf"></fpms-form-hint>
                                    </div>
                                </form>
                            }
                        </div>
                        <!-- DEC-244: the person's own profile; they may change only how to reach them and whom to call. -->
                        @if (me) {
                            <div class="fpms-panel">
                                <div class="fpms-panel-head fpms-flex fpms-align-center-items tw:justify-between tw:gap-2">
                                    <h3 class="fpms-panel-title">My work profile</h3>
                                    @if (me.canEdit) {
                                        <a class="fpms-button fpms-button-compact fpms-button-outline" [routerLink]="['/app/farm/people', me.id]">Open</a>
                                    }
                                </div>
                                <div class="fpms-panel-body">
                                    <dl class="fpms-facts fpms-facts-panel">
                                        <div><dt>Name</dt><dd>{{ me.fullName }}</dd></div>
                                        <div><dt>Position</dt><dd>@if (me.position) { {{ me.position }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                        <div><dt>Date hired</dt><dd>@if (me.hiredOn) { {{ me.hiredOn | farmDate }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                        <div><dt>Licenses and certificates</dt><dd>
                                            @for (c of me.credentials; track c.id) {
                                                <div>{{ c.name }}@if (c.expiryDate) { <span class="fpms-muted"> · {{ c.isExpired ? 'expired' : 'expires' }} {{ c.expiryDate | farmDate }}</span> }</div>
                                            } @empty {
                                                <span class="fpms-none">—</span>
                                            }
                                        </dd></div>
                                    </dl>
                                    <p class="fpms-small fpms-muted fpms-no-bottom tw:mt-2">The Farm Owner keeps the rest of your profile. Tell them if something is wrong.</p>
                                </div>
                                <form #cf="ngForm" (ngSubmit)="saveContact()" fpmsReview="contact details" novalidate>
                                    <div class="fpms-panel-body tw:pt-0">
                                        <h4 class="fpms-section-h">Contact details</h4>
                                        <div class="fpms-field">
                                            <label for="mph">Phone</label>
                                            <input id="mph" fpmsPhone class="fpms-control" [class.is-invalid]="mph.invalid && mph.touched" name="phone" [(ngModel)]="contact.phone" #mph="ngModel" placeholder="0917 123 4567" />
                                            @if (mph.invalid && mph.touched) { <small class="fpms-help fpms-danger">{{ PHONE_MESSAGE }}</small> }
                                        </div>
                                        <div class="fpms-field">
                                            <label for="mad">Address</label>
                                            <input id="mad" class="fpms-control" name="address" [(ngModel)]="contact.address" maxlength="250" />
                                        </div>
                                        <h4 class="fpms-section-h">Emergency contact</h4>
                                        <div class="fpms-grid-row">
                                            <div class="fpms-field fpms-col-md-7">
                                                <label for="men">Name</label>
                                                <input id="men" class="fpms-control" name="emergencyName" [(ngModel)]="contact.emergencyName" maxlength="128" />
                                            </div>
                                            <div class="fpms-field fpms-col-md-5">
                                                <label for="mer">Relationship</label>
                                                <input id="mer" class="fpms-control" name="emergencyRelationship" [(ngModel)]="contact.emergencyRelationship" maxlength="40" />
                                            </div>
                                        </div>
                                        <div class="fpms-field">
                                            <label for="mep">Phone</label>
                                            <input id="mep" fpmsPhone class="fpms-control" [class.is-invalid]="mep.invalid && mep.touched" name="emergencyPhone" [(ngModel)]="contact.emergencyPhone" #mep="ngModel" placeholder="0917 123 4567" />
                                            @if (mep.invalid && mep.touched) { <small class="fpms-help fpms-danger">{{ PHONE_MESSAGE }}</small> }
                                        </div>
                                    </div>
                                    <div class="fpms-panel-foot">
                                        <button class="fpms-button fpms-button-primary" type="submit" [disabled]="busy() || !cf.form.valid">Save contact details</button>
                                        <fpms-form-hint [form]="cf"></fpms-form-hint>
                                    </div>
                                </form>
                            </div>
                        }
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Review before saving</h3></div>
                            <div class="fpms-panel-body" role="radiogroup" aria-label="Review before saving">
                                <div class="fpms-check custom-radio fpms-space-bottom-2">
                                    <input type="radio" class="fpms-check-input" name="review" id="review-all" [checked]="reviewMode === 'all'" (change)="setReviewMode('all')" />
                                    <label class="fpms-check-label" for="review-all">New records and changes</label>
                                    <small class="fpms-help fpms-muted fpms-space-top-0">Every save shows what will be saved first.</small>
                                </div>
                                <div class="fpms-check custom-radio fpms-space-bottom-2">
                                    <input type="radio" class="fpms-check-input" name="review" id="review-changes" [checked]="reviewMode === 'changes'" (change)="setReviewMode('changes')" />
                                    <label class="fpms-check-label" for="review-changes">Changes only</label>
                                    <small class="fpms-help fpms-muted fpms-space-top-0">New records save straight away; changes to saved records are still shown first.</small>
                                </div>
                                <small class="fpms-help fpms-muted">Removals always ask first. Saved on this device only.</small>
                            </div>
                        </div>
                    </div>
                    <div class="fpms-col-lg-6">
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Change password</h3></div>
                            <form #wf="ngForm" (ngSubmit)="changePassword()" novalidate>
                                <div class="fpms-panel-body">
                                    <div class="fpms-field">
                                        <label for="cur">Current password</label>
                                        <input id="cur" type="password" class="fpms-control" name="current" [(ngModel)]="pw.current" required autocomplete="current-password" />
                                    </div>
                                    <div class="fpms-field">
                                        <label for="nw">New password</label>
                                        <input id="nw" type="password" class="fpms-control" name="next" [(ngModel)]="pw.next" required minlength="8" autocomplete="new-password" />
                                        <small class="fpms-help fpms-muted">At least 8 characters with upper- and lower-case letters and a digit.</small>
                                    </div>
                                    <div class="fpms-field">
                                        <label for="cf">Confirm new password</label>
                                        <input id="cf" type="password" class="fpms-control" name="confirm" [(ngModel)]="pw.confirm" required autocomplete="new-password" />
                                        @if (pw.confirm && pw.confirm !== pw.next) {
                                            <small class="fpms-danger">Passwords do not match.</small>
                                        }
                                    </div>
                                </div>
                                <div class="fpms-panel-foot">
                                    <button class="fpms-button fpms-button-primary" type="submit" [disabled]="busy() || !wf.form.valid || pw.next.length < 8 || pw.next !== pw.confirm">Change password</button>
                                    <fpms-form-hint [form]="wf"></fpms-form-hint>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    `,
})
export class MyAccountComponent extends FpmsPage implements OnInit {
    reviewMode: ReviewMode = savedReviewMode();

    setReviewMode(mode: ReviewMode): void {
        this.reviewMode = mode;
        this.feedback.reviewMode = mode;
        saveReviewMode(mode);
        this.notifySaved(mode === 'all' ? 'New records and changes are reviewed before saving.' : 'Only changes are reviewed before saving.');
    }
    p: any = null;
    pw = { current: '', next: '', confirm: '' };
    readonly PHONE_MESSAGE = PHONE_MESSAGE;
    /** The signed-in person's work profile (DEC-244), or null when the farm has not recorded one. */
    me: any = null;
    contact: any = {};

    async ngOnInit(): Promise<void> {
        const [p] = await Promise.all([this.api.get<any>('Profile', 'GetMyProfile'), this.loadMe()]);
        this.p = p;
    }

    private async loadMe(): Promise<void> {
        try {
            this.me = await this.api.get<any>('Personnel', 'GetMine');
        } catch {
            this.me = null; // the profile is extra here; the rest of the page still works without it
        }
        const m = this.me;
        this.contact = m
            ? { rowVersion: m.rowVersion, phone: tidyPhone(m.phone), address: m.address, emergencyName: m.emergencyName, emergencyRelationship: m.emergencyRelationship, emergencyPhone: tidyPhone(m.emergencyPhone) }
            : {};
    }

    async saveContact(): Promise<void> {
        if (await this.act(() => this.api.put('Personnel', 'UpdateMine', this.contact))) {
            this.notifySaved('Contact details saved.');
            await this.loadMe();
        }
    }

    async saveProfile(): Promise<void> {
        if (await this.act(() => this.api.put('Profile', 'UpdateMyProfile', this.p))) {
            this.notifySaved('Profile saved.');
        }
    }

    async changePassword(): Promise<void> {
        if (await this.act(() => this.api.post('Profile', 'ChangeMyPassword', { currentPassword: this.pw.current, newPassword: this.pw.next }))) {
            // Changing the password renews the security stamp, which ends every session (DEC-37), including this one.
            Promise.resolve(abp.message.info('Password changed. Please sign in again with your new password.', 'Password changed')).then(() => signOutLocally());
        }
    }
}
