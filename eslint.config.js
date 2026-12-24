// One job: a name that nobody declared is a crash waiting for the right save file.
import globals from 'globals';
export default [{ files: ['src/**/*.js', 'tools/**/*.mjs'], languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser, ...globals.node } }, rules: { 'no-undef': 'error', 'no-const-assign': 'error', 'no-dupe-keys': 'error', 'no-redeclare': ['error', { builtinGlobals: false }] } }];
