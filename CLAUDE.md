# Working in this repo

Farm Production Management System for shrimp farms. ASP.NET Boilerplate 10.2 (.NET 9) API in `aspnet-core/`, Angular 19.2 client in `angular/`. Read `architecture.md` for the system and `decisions.md` before changing a behaviour that has a DEC number.

## UI work (Angular client)

### Design system: use it, don't add to it ad hoc
- Styles live in `angular/src/styles/_tokens.scss` (the shrimp.io palette, DEC-151), `angular/src/shared/fpms/fpms.less` (base), `themes/theme.less` (Bootstrap 4 overrides), `shell.less` (sidebar, top bar, section tabs and phone tab bar; the only file that styles the shell, DEC-152) and `pages/_shared.less` (cross-page presentation), loaded through `shared/core.less`. Components use inline templates and Bootstrap classes plus the `fpms-*` classes in those files.
- Tailwind utilities are available with the `tw:` prefix (`tw:flex`, `tw:md:grid-cols-2`), from `angular/src/styles/tailwind.css` (DEC-165). It has no preflight, so Bootstrap stays the base, and its theme holds only the design tokens (`tw:bg-orange-soft`, `tw:text-muted`, `tw:rounded-card`); Tailwind's own palette is switched off. Use it for layout and one-off presentation in templates; keep shared, repeated patterns as `fpms-*` classes. New tokens go in `_tokens.scss` and are mapped in `tailwind.css`, never typed as a value in a class.
- Colors, radii, shadows and motion come from the `--fpms-*` variables. Do not write a new hex value in a component or a new rule outside those files. There is one theme (DEC-151): no dark mode and no alternative palette.
- Status colors keep their meaning: success green, warning gold, error red, info blue. The brand orange and the logo's green are never used as a status. A state is never shown by color alone; it also has text or an icon.
- Radius follows role (`--fpms-r-control`, `-tile`, `-card`), not one value for everything.
- Type is system fonts only (`--fpms-font`). The farm network has no Internet, so no web fonts, CDN links or remote assets. Add libraries with npm so they are bundled.
- Sizes follow the reference app (DEC-146): at 1025px and wider, controls and buttons are 32px tall (28px small, 40px large), field and body text 14px, labels 13px, hints, badges and column titles 12px. Page body text is not below 14px; 12 to 13px is for labels, hints, badges and column titles only. Tablets and phones (1024px and narrower) keep the tablet-size touch targets in `fpms.less`, and fields are 16px under 768px. Contrast stays at WCAG 2.2 AA. Respect `prefers-reduced-motion`; motion is small (about 160ms) and answers a person's action.
- Check any UI change at desktop (1440 px), tablet (900 px, icon sidebar) and phone (390 px, tab bar) widths.

### Angular conventions in use
- Standalone components with `imports: FPMS_IMPORTS` (`app/fpms/shared-imports.ts`). Pages extend `FpmsPage` (`shared/fpms/fpms-page.ts`) for the API client, permissions, labels, `busy()` and drafts. Do not add NgModules; the existing ones are root and shared plumbing only.
- Built-in control flow (`@if`, `@for` with `track`, `@let`). No `*ngIf` or `*ngFor`.
- The app is zoneless (`provideExperimentalZonelessChangeDetection`). Do not assume zone.js; follow how neighbouring pages refresh the view after an async call. New component state uses signals where the page already does. New shared components use `OnPush`.
- Every list or sheet handles its states: `<fpms-loading>`, `@empty` with `<fpms-empty>`, an error the person can act on, and a disabled action while `busy()` is true, so a double tap cannot save twice.
- Reuse `fpms-page-header`, `fpms-badge`, `fpms-empty`, `fpms-loading` and the pipes in `FPMS_PIPES` before building a new one.
- Pages are also shown in the log drawer and the logging wizard (`embedded`). Anything fixed or sticky must not break there.

### Writing in the interface
Sentence case, plain verbs, the same word for an action throughout (a button that says "Save" produces "Saved"). Errors say what happened and what to do next. No apologies, no filler.

### Checking a change
From `angular/`: `yarn lint`, `yarn build` (or `ng build`) and `yarn test`. Fix template binding errors before reporting a change as done. If you cannot build (no `node_modules`), say so and list what is unchecked. Every push also runs them in GitHub Actions (`.github/workflows/build.yml`), with the .NET build and tests.

## Notable decisions
Record behaviour or design decisions in `decisions.md` in its existing DEC format, and user-visible changes in `changelog.md`.
