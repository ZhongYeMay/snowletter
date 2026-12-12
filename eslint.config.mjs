import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
export default [
 {ignores:['dist/**','node_modules/**','artifacts/**','playwright-report/**','test-results/**']},
 js.configs.recommended,
 ...tseslint.configs.recommended,
 {files:['src/**/*.{ts,tsx}'],languageOptions:{globals:globals.browser}},
 {files:['server/**/*.mjs','tests/**/*.{ts,mjs}','*.ts'],languageOptions:{globals:globals.node}},
 {files:['tests/performance.mjs'],languageOptions:{globals:globals.browser}},
 {files:['public/sw.js'],languageOptions:{globals:globals.serviceworker}},
 {rules:{'@typescript-eslint/no-unused-vars':['error',{argsIgnorePattern:'^_',varsIgnorePattern:'^_'}]}}
];
