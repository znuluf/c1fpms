import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AppSessionService } from '../session/app-session.service';

/** Home, sign-in and register pages: a user who is already signed in goes straight into the app. */
export const signedOutGuard: CanActivateFn = () => {
    const router = inject(Router);
    const user = inject(AppSessionService).user;
    if (!user) {
        return true;
    }
    // Signed in with a temporary password: finish changing it (or sign out there) before anything else.
    return router.parseUrl(user.shouldChangePasswordOnNextLogin ? '/account/change-password' : '/app');
};
