import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
export default [
 {ignores:['dist/**','node_modules/**','artifacts/**','playwright-report/**','test-results/**']},
 js.configs.recommended,
 ...tseslint.configs.recommended,
 {files:['src/**/*.{ts,tsx}'],languageOptions:{globals:globals.browser}},
 {files:['server/**/*.mjs','tests/**/*.{ts,mjs}','*.ts'],languageOptions:{globals:globals.node}},
 {files:['hosting/sites/package.mjs','hosting/pages/prepare.mjs'],languageOptions:{globals:globals.node}},
 {files:['hosting/sites/worker.mjs'],languageOptions:{globals:{...globals.serviceworker,assets:'readonly'}}},
 {files:['supabase/functions/**/*.ts'],languageOptions:{globals:{Deno:'readonly',Buffer:'readonly'}}},
 {files:['tests/performance.mjs','tests/pages-smoke.mjs'],languageOptions:{globals:globals.browser}},
 {files:['public/sw.js'],languageOptions:{globals:globals.serviceworker}},
 {rules:{'@typescript-eslint/no-unused-vars':['error',{argsIgnorePattern:'^_',varsIgnorePattern:'^_'}]}}
];
