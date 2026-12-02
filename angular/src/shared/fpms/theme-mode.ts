/**
 * Colour theme choice, kept per browser (DEC-147).
 * - 'light' and 'dark' are shrimp.io's two looks; 'system' follows the device's setting.
 * - 'neutral' is the light, higher-contrast graphite theme, kept for people who need it.
 * Light is the default. Dark sets <html class="dark">; Neutral sets <html data-theme="neutral">; never both.
 */
export type ThemeMode = 'light' | 'dark' | 'system' | 'neutral';

export const THEME_MODES: { value: ThemeMode; label: string; hint: string }[] = [
    { value: 'light', label: 'Light', hint: 'Warm white pages with ink navy. The default look.' },
    { value: 'dark', label: 'Dark', hint: 'Dark navy pages. Easier on the eyes at night.' },
    { value: 'system', label: 'System', hint: "Follows this device's light or dark setting." },
    { value: 'neutral', label: 'High contrast', hint: 'Graphite and blue on white, with stronger contrast.' },
];

const KEY = 'fpms.theme';
const VALUES: ThemeMode[] = ['light', 'dark', 'system', 'neutral'];

export function savedTheme(): ThemeMode {
    try {
        const v = localStorage.getItem(KEY);
        // 'farm' was the name of the default theme before DEC-147, so it falls through to 'light'.
        return VALUES.includes(v as ThemeMode) ? (v as ThemeMode) : 'light';
    } catch {
        return 'light';
    }
}

function darkQuery(): MediaQueryList | null {
    return typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
}

let following = false;

function paint(mode: ThemeMode): void {
    const root = document.documentElement;
    const dark = mode === 'dark' || (mode === 'system' && !!darkQuery()?.matches);
    root.classList.toggle('dark', dark);
    if (mode === 'neutral') {
        root.setAttribute('data-theme', 'neutral');
    } else {
        root.removeAttribute('data-theme');
    }
}

/** Sets <html class="dark"> and data-theme. Call once at start-up, then again whenever the person changes it. */
export function applyTheme(mode: ThemeMode, remember = false): void {
    paint(mode);
    if (remember) {
        try {
            localStorage.setItem(KEY, mode);
        } catch {
            // Storage can be blocked; the choice then lasts until the page is reloaded.
        }
    }
    // With 'system', repaint when the device switches between light and dark.
    const query = darkQuery();
    if (query && !following) {
        following = true;
        query.addEventListener('change', () => {
            if (savedTheme() === 'system') {
                paint('system');
            }
        });
    }
}
