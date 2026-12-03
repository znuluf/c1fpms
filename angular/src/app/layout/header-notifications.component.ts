import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { AttentionService } from '../fpms/attention.service';

/**
 * The bell (DEC-171). It opens the drawer with Needs attention and the notification messages. Its count is what needs
 * acting on today plus unread messages, so a red number always means something to do.
 */
@Component({
    selector: 'header-notifications',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @if (att.enabled) {
            <li class="nav-item">
                <button
                    type="button"
                    class="nav-link fpms-bell"
                    [attr.aria-label]="label()"
                    [attr.aria-expanded]="att.open()"
                    (click)="att.open() ? att.hide() : att.show()">
                    <i class="far fa-bell" aria-hidden="true"></i>
                    @if (count() > 0) {
                        <span class="badge badge-danger navbar-badge" aria-hidden="true">{{ count() > 99 ? '99+' : count() }}</span>
                    }
                </button>
            </li>
        }
    `,
})
export class HeaderNotificationsComponent implements OnInit {
    readonly att = inject(AttentionService);
    /**
     * DEC-183: the messages repeat what Needs attention lists (an alert is both), so the number is what to act on today;
     * with nothing to act on, the unread messages. Adding the two counted one alert twice.
     */
    readonly count = computed(() => this.att.urgent() || this.att.unread());
    readonly label = computed(() =>
        this.att.urgent()
            ? `Notifications: ${this.att.urgent()} to act on today`
            : this.att.unread()
              ? `Notifications: ${this.att.unread()} unread messages`
              : 'Notifications'
    );

    ngOnInit(): void {
        this.att.start();
    }
}
