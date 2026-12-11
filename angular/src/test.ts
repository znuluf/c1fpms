// This entry point initializes the test bed and imports the specs used by Karma.

import { getTestBed } from '@angular/core/testing';
import { BrowserDynamicTestingModule, platformBrowserDynamicTesting } from '@angular/platform-browser-dynamic/testing';
import './shared/fpms/strict-number-input.directive.spec';
import './shared/fpms/crate-grid.component.spec';
import './shared/fpms/search-select.component.spec';
import './shared/fpms/boxes.spec';
import './shared/fpms/nav-history.spec';
import './shared/fpms/farm-time.spec';
import './shared/fpms/tally-table.component.spec';
import './app/fpms/logbook/log-entry.component.spec';
import './welcome/welcome.component.spec';

// Unfortunately there's no typing for the `__karma__` variable. Just declare it as any.
/* eslint-disable no-var */
declare var __karma__: any;

// Prevent Karma from running prematurely.
__karma__.loaded = function () {};

// First, initialize the Angular testing environment.
getTestBed().initTestEnvironment(BrowserDynamicTestingModule, platformBrowserDynamicTesting(), {
    teardown: { destroyAfterEach: false },
});
// Finally, start Karma to run the tests.
__karma__.start();
