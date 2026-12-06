/**
 * @file ESLint configuration: WordPress rules plus the project rules in AGENTS.md.
 */

/**
 * External dependencies
 */
import comments from '@eslint-community/eslint-plugin-eslint-comments/configs';
import wordpress from '@wordpress/eslint-plugin';

export default [
	{
		// Generated files and third-party code.
		ignores: [
			'build/**',
			'**/build-module/**',
			'**/build-style/**',
			'vendor/**',
			'artifacts/**',
		],
	},
	...wordpress.configs.recommended,
	comments.recommended,
	{
		// Every disable comment must give a reason after `--`.
		rules: {
			'@eslint-community/eslint-comments/require-description': [
				'error',
				{ ignore: [] },
			],
			'@wordpress/i18n-text-domain': [
				'error',
				{ allowedTextDomain: 'wp-kaliedo' },
			],
		},
	},
	{
		files: [ '**/*.{js,jsx,mjs,cjs,ts,tsx}' ],
		rules: {
			// Require file-level docblocks.
			'jsdoc/require-file-overview': 'error',
			// Require docblocks on functions, classes and methods.
			'jsdoc/require-jsdoc': [
				'error',
				{
					require: {
						ArrowFunctionExpression: true,
						ClassDeclaration: true,
						ClassExpression: true,
						FunctionDeclaration: true,
						FunctionExpression: true,
						MethodDefinition: true,
					},
				},
			],
			// React is only used through @wordpress/element.
			'no-restricted-imports': [
				'error',
				{
					paths: [ 'react', 'react-dom' ].map( ( name ) => ( {
						name,
						message: 'Import from @wordpress/element instead.',
					} ) ),
				},
			],
		},
	},
	{
		// Test files may import the test tools, which are dev dependencies of the
		// root package rather than of the package that holds the test.
		files: [ '**/*.test.{ts,tsx}' ],
		rules: {
			'import/no-extraneous-dependencies': [
				'error',
				{ devDependencies: true, packageDir: import.meta.dirname },
			],
		},
	},
];
