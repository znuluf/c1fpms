import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppAuthService } from '@shared/auth/app-auth.service';
import { FpmsApiService } from '@shared/fpms/api.service';
import { AppSessionService } from '@shared/session/app-session.service';

/** Forced change of a temporary password at first sign-in (AC-02, AC-22). */
@Component({
    standalone: true,
    imports: [FormsModule],
    template: `
        <h2 class="tw:m-0 tw:text-xl tw:font-bold tw:tracking-tight tw:text-ink">Choose a new password</h2>
        <p class="tw:mt-1 tw:mb-5 tw:text-[13px] tw:text-muted">Your account has a temporary password. Set your own password to continue.</p>
        @if (!auth.pendingPasswordChange) {
            <div class="alert alert-info small">Sign in with your temporary password first.</div>
            <button class="fpms-button fpms-button-primary fpms-button-block" (click)="auth.logout()">Go to sign in</button>
        } @else {
            <form #f="ngForm" (ngSubmit)="save()" novalidate>
                <div class="form-group">
                    <label for="current">Temporary password</label>
                    <input id="current" type="password" class="form-control" name="current" [(ngModel)]="current" required />
                </div>
                <div class="form-group">
                    <label for="next">New password</label>
                    <input id="next" type="password" class="form-control" name="next" [(ngModel)]="next" required minlength="8" />
                    <small class="form-text text-muted">At least 8 characters with upper- and lower-case letters and a digit.</small>
                </div>
                <div class="form-group">
                    <label for="confirm">Confirm new password</label>
                    <input id="confirm" type="password" class="form-control" name="confirm" [(ngModel)]="confirm" required />
                    @if (confirm && confirm !== next) {
                        <small class="text-danger">Passwords do not match.</small>
                    }
                </div>
                <button type="submit" class="fpms-button fpms-button-primary fpms-button-block" [disabled]="saving() || !current || next.length < 8 || next !== confirm">
                    Save and continue
                </button>
                <button type="button" class="fpms-button fpms-button-link fpms-button-block" (click)="auth.logout()">Cancel and sign out</button>
            </form>
        }
    `,
})
export class ChangePasswordComponent {
    auth = inject(AppAuthService);
    private api = inject(FpmsApiService);
    private session = inject(AppSessionService);
    saving = signal(false);
    current = '';
    next = '';
    confirm = '';

    constructor() {
        // After a reload, or on coming back later, the sign-in that started the change is gone: take it from the session.
        const user = this.session.user;
        if (!this.auth.pendingPasswordChange && user?.shouldChangePasswordOnNextLogin) {
            this.auth.pendingPasswordChange = { farmCode: this.session.tenant?.tenancyName ?? '', userName: user.userName };
        }
    }

    async save(): Promise<void> {
        this.saving.set(true);
        try {
            await this.api.post('Profile', 'ChangeMyPassword', { currentPassword: this.current, newPassword: this.next });
            abp.notify.success('Password changed.');
            const pending = this.auth.pendingPasswordChange;
            this.auth.pendingPasswordChange = null;
            // The temporary-password token can only reach the change-password endpoint: drop it before signing in again.
            this.auth.logout(false);
            this.auth.farmCode = pending.farmCode;
            this.auth.authenticateModel.userNameOrEmailAddress = pending.userName;
            this.auth.authenticateModel.password = this.next;
            await this.auth.authenticate();
        } catch {
            /* shown by the interceptor */
        } finally {
            this.saving.set(false);
        }
    }
}
