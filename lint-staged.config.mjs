/**
 * @file lint-staged configuration: checks the staged files in the pre-commit hook.
 * The whole project is checked by `npm run lint`, `composer lint` and CI.
 */

export default {
	'*.{js,jsx,mjs,cjs,ts,tsx}': [ 'prettier --write', 'eslint' ],
	'*.scss': [ 'prettier --write', 'stylelint' ],
	'*.json': 'prettier --write',
	// Needs `composer install`.
	'*.php': 'vendor/bin/phpcs',
};
