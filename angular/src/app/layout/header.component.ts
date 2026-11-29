import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { HeaderLeftNavbarComponent } from './header-left-navbar.component';
import { HeaderClockComponent } from './header-clock.component';
import { HeaderNotificationsComponent } from './header-notifications.component';
import { HeaderOutboxComponent } from './header-outbox.component';
import { AppSessionService } from '@shared/session/app-session.service';
import { AppAuthService } from '@shared/auth/app-auth.service';

@Component({
    selector: 'app-header',
    templateUrl: './header.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [HeaderLeftNavbarComponent, HeaderClockComponent, HeaderNotificationsComponent, HeaderOutboxComponent],
})
export class HeaderComponent {
    private session = inject(AppSessionService);
    private authService = inject(AppAuthService);

    readonly isHost = !this.session.tenant;
    readonly userName =
        `${this.session.user?.name ?? ''} ${this.session.user?.surname ?? ''}`.trim() ||
        (this.session.user?.userName ?? '');

    switchUser(): void {
        this.authService.logout();
    }
}
