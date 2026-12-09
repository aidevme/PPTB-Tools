// ESLint is used here only to check TSDoc comment syntax (`npm run lint:tsdoc`); there's no general lint setup.
import tsParser from '@typescript-eslint/parser';
import tsdoc from 'eslint-plugin-tsdoc';

export default [
    {
        files: ['src/**/*.{ts,tsx}'],
        languageOptions: { parser: tsParser },
        plugins: { tsdoc },
        rules: { 'tsdoc/syntax': 'warn' },
    },
];
