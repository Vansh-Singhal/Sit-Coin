import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

export default [
    { ignores: ['**/dist', '**/node_modules', 'playwright-report', 'test-results'] },
    js.configs.recommended,
    {
        files: ['**/*.js'],
        languageOptions: { globals: globals.node },
        rules: { 'no-unused-vars': ['error', { ignoreRestSiblings: true, argsIgnorePattern: '^next$' }] },
    },
    // These run small functions inside the page.
    { files: ['e2e/**/*.js'], languageOptions: { globals: globals.browser } },
    {
        files: ['frontend/src/**/*.{js,jsx}'],
        languageOptions: { globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
        plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
        rules: {
            'react-hooks/rules-of-hooks': 'error',
            'react-hooks/exhaustive-deps': 'warn',
            'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
        },
    },
];
