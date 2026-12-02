import { Component, OnInit, ViewEncapsulation, Renderer2, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs/operators';
import { AccountHeaderComponent } from './layout/account-header.component';
import { AccountFooterComponent } from './layout/account-footer.component';

@Component({
    templateUrl: './account.component.html',
    encapsulation: ViewEncapsulation.None,
    standalone: true,
    imports: [AccountHeaderComponent, RouterOutlet, AccountFooterComponent],
})
export class AccountComponent implements OnInit {
    private readonly router = inject(Router);

    /** Registration is one wide card; sign-in and password change sit beside the introduction (DEC-165). */
    readonly wide = toSignal(
        this.router.events.pipe(
            filter((e): e is NavigationEnd => e instanceof NavigationEnd),
            map((e) => e.urlAfterRedirects.includes('/register')),
            startWith(this.router.url.includes('/register'))
        ),
        { initialValue: this.router.url.includes('/register') }
    );

    constructor(private renderer: Renderer2) {}

    ngOnInit(): void {
        this.renderer.addClass(document.body, 'login-page');
        this.renderer.addClass(document.body, 'fpms-account');
    }
}
