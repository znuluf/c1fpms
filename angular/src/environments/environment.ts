// The file contents for the current environment will overwrite these during build.
// The build system defaults to the dev environment which uses `environment.ts`, but if you do
// `ng build --env=prod` then `environment.prod.ts` will be used instead.
// The list of which env maps to which file can be found in `angular-cli.json`.

export const environment = {
    production: false,
    appConfig: 'appconfig.json',
    /**
     * One-click sign-in buttons on the login page, development only (see docs/dev-accounts.md).
     * environment.prod.ts leaves this empty, so these never reach a production build.
     */
    devAccounts: [
        { group: 'USM Aqua GenSan (FPMS_Simple)', label: 'Emes (owner)', farmCode: 'rkabubba-aqua', userName: 'emesyu', password: 'Fpms@2026' },
        { group: 'USM Aqua GenSan (FPMS_Simple)', label: 'Reteid (tech)', farmCode: 'rkabubba-aqua', userName: 'rajac', password: 'Fpms@2026' },
        { group: 'USM Aqua GenSan (FPMS_Simple)', label: 'Jun (tech)', farmCode: 'rkabubba-aqua', userName: 'jdacera', password: 'Fpms@2026' },
        { group: 'Sarangani Aqualand (FPMS_Simple)', label: 'Haraf (owner)', farmCode: 'sarangani-aqualand', userName: 'hilusyam', password: 'Fpms@2026' },
        { group: 'Sarangani Aqualand (FPMS_Simple)', label: 'Yam (tech)', farmCode: 'sarangani-aqualand', userName: 'ysuli', password: 'Fpms@2026' },
        { group: 'System Administrator', label: 'Admin', farmCode: '', userName: 'admin', password: 'Fpms@2026' },
    ] as DevAccount[],
};

export interface DevAccount {
    group: string;
    label: string;
    farmCode: string;
    userName: string;
    password: string;
}
