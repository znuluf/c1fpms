/** Locale configured by ABP for the signed-in user, with the browser locale as a startup fallback. */
export function appLocale(): string {
    return typeof abp !== 'undefined' && abp.localization?.currentLanguage?.name
        ? abp.localization.currentLanguage.name
        : Intl.NumberFormat().resolvedOptions().locale || 'en-PH';
}

/** Format a number in the active app locale while keeping the requested precision. */
export function formatNumber(value: number, decimals = 0, trim = false): string {
    return new Intl.NumberFormat(appLocale(), {
        minimumFractionDigits: trim ? 0 : decimals,
        maximumFractionDigits: decimals,
    }).format(value);
}
