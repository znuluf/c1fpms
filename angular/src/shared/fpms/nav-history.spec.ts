import { Component, provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { SpyLocation, provideLocationMocks } from '@angular/common/testing';
import { Router, provideRouter } from '@angular/router';
import { NavHistory } from './nav-history';

@Component({ standalone: true, template: '' })
class BlankComponent {}

describe('NavHistory (DEC-232)', () => {
    let router: Router;
    let nav: NavHistory;
    let location: SpyLocation;

    const go = (url: string, replaceUrl = false) => router.navigateByUrl(url, { replaceUrl });
    const settle = () => new Promise((r) => setTimeout(r));

    beforeEach(async () => {
        TestBed.configureTestingModule({
            providers: [
                provideExperimentalZonelessChangeDetection(),
                provideLocationMocks(),
                provideRouter([{ path: '**', component: BlankComponent }]),
            ],
        });
        router = TestBed.inject(Router);
        nav = TestBed.inject(NavHistory);
        location = TestBed.inject(Location) as SpyLocation;
        // Listen for the browser's Back, as the running app does.
        router.initialNavigation();
        await go('/app/harvests');
    });

    it('does not list the page a form saved back to twice', async () => {
        await go('/app/harvests/h1');
        await go('/app/sales/new?harvestId=h1');
        await go('/app/harvests/h1', true);
        expect(nav.previous()).toBe('/app/harvests');
    });

    it('returns to the page before by stepping back in the browser', async () => {
        await go('/app/harvests/h1');
        await go('/app/sales/new?harvestId=h1');
        const back = spyOn(location, 'back').and.callThrough();
        await nav.returnTo('/app/harvests/h1');
        await settle();
        expect(back).toHaveBeenCalled();
        expect(router.url).toBe('/app/harvests/h1');
        expect(nav.previous()).toBe('/app/harvests');
    });

    it('navigates when the page is not the one before', async () => {
        await go('/app/sales');
        await go('/app/sales/new');
        const back = spyOn(location, 'back');
        await nav.returnTo('/app/sales/s1');
        expect(back).not.toHaveBeenCalled();
        expect(router.url).toBe('/app/sales/s1');
        expect(nav.previous()).toBe('/app/sales');
    });

    it('skips forms when finding the previous page', async () => {
        await go('/app/sales/s1');
        await go('/app/sales/s1/edit');
        await go('/app/sales/s1/tally');
        expect(nav.previous()).toBe('/app/sales/s1');
    });
});
