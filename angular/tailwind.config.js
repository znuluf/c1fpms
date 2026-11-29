/**
 * Tailwind runs alongside Bootstrap 4 and the FPMS LESS theme, so it is fenced in:
 * - every utility is prefixed `tw-` so it never collides with Bootstrap class names (`.flex`, `.border`, `.text-muted`...);
 * - Preflight is off so Bootstrap's reboot stays the only CSS reset;
 * - utilities are `!important` so they win over the older, more specific LESS selectors they replace.
 * Colours point at the existing FPMS design tokens, so both stacks share one palette.
 */
/** @type {import('tailwindcss').Config} */
module.exports = {
    prefix: 'tw-',
    important: true,
    content: ['./src/**/*.{html,ts}'],
    corePlugins: {
        preflight: false,
    },
    theme: {
        extend: {
            colors: {
                ink: 'var(--fpms-text)',
                muted: 'var(--fpms-muted)',
                line: 'var(--fpms-line)',
                'line-strong': 'var(--fpms-line-strong)',
                paper: 'var(--fpms-surface)',
                ground: 'var(--fpms-bg)',
                primary: {
                    DEFAULT: 'var(--fpms-primary)',
                    dark: 'var(--fpms-primary-dark)',
                    tint: 'var(--fpms-tide-50)',
                },
                accent: {
                    DEFAULT: 'var(--fpms-accent)',
                    soft: 'var(--fpms-accent-50)',
                    text: 'var(--fpms-accent-text)',
                },
                success: 'var(--fpms-success)',
                warning: 'var(--fpms-warning)',
                danger: 'var(--fpms-error)',
            },
            fontFamily: {
                sans: 'var(--fpms-font)',
                mono: 'var(--fpms-mono)',
            },
            boxShadow: {
                card: '0 1px 2px rgb(16 24 40 / 0.04), 0 1px 3px rgb(16 24 40 / 0.06)',
                'card-hover': '0 4px 12px rgb(16 24 40 / 0.08), 0 2px 4px rgb(16 24 40 / 0.04)',
            },
        },
    },
    plugins: [
        // `nav-mini:` styles apply while the sidebar is collapsed to its icon rail and not peeking open (DEC-119, DEC-120).
        function ({ addVariant }) {
            addVariant('nav-mini', 'body.fpms-nav-mini:not(.fpms-nav-peek) &');
        },
    ],
};
