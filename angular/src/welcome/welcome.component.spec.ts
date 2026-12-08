import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { WelcomeComponent } from './welcome.component';

describe('WelcomeComponent', () => {
    let fixture: ComponentFixture<WelcomeComponent>;

    beforeEach(async () => {
        document.body.classList.add('login-page', 'fpms-account', 'fpms-shell-active');

        await TestBed.configureTestingModule({
            imports: [WelcomeComponent],
            providers: [provideExperimentalZonelessChangeDetection(), provideRouter([])],
        }).compileComponents();

        fixture = TestBed.createComponent(WelcomeComponent);
        fixture.detectChanges();
    });

    afterEach(() => {
        fixture?.destroy();
        document.body.classList.remove('login-page', 'fpms-account', 'fpms-shell-active', 'fpms-welcome-page');
    });

    it('renders the landing headline, actions, and Shrimp.io footer', () => {
        const el: HTMLElement = fixture.nativeElement;
        expect(el.querySelector('h1')?.textContent?.trim()).toBe('Feed. Log. Harvest.');

        const links = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
        expect(links).toContain('/account/register');
        expect(links).toContain('/account/login');

        expect(el.querySelector('footer')?.textContent?.trim()).toContain('Shrimp.io');
    });

    it('isolates body mode classes on init and cleans up on destroy', () => {
        expect(document.body.classList.contains('fpms-welcome-page')).toBeTrue();
        expect(document.body.classList.contains('login-page')).toBeFalse();
        expect(document.body.classList.contains('fpms-account')).toBeFalse();
        expect(document.body.classList.contains('fpms-shell-active')).toBeFalse();

        fixture.destroy();
        expect(document.body.classList.contains('fpms-welcome-page')).toBeFalse();
    });
});
