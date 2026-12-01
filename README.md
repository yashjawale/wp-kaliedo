# WP Kaliedo

A WordPress plugin providing blocks, built with
[`@wordpress/build`](https://www.npmjs.com/package/@wordpress/build) (`wp-build`).

## Development

Requires Node 24.18+ and npm 11.18+, PHP and Composer (for PHP linting), and Docker
for the local WordPress environment. With nvm, `nvm install` sets up the version in
`.nvmrc`.

```bash
npm install
composer install
npm run build        # or: npm run dev (watch mode)
npm run typecheck    # wp-build strips types without checking them
npm run env start    # http://localhost:8888 (admin / password)
```

## Linting

```bash
npm run lint         # ESLint (TS/JS) and Stylelint (SCSS)
npm run format       # format with Prettier
composer lint        # PHP_CodeSniffer: WordPress standards, PHP 7.4+ compatibility
composer format      # fix PHP problems automatically
```

Tool versions follow the
[Gutenberg repository](https://github.com/WordPress/gutenberg). As there, `tsc` is
TypeScript 7, while the `typescript` package is an alias for TypeScript 6 because the
ESLint TypeScript parser does not support 7 yet. The `overrides` in `package.json` let
older ESLint plugins install with ESLint 10.

## Layout

- `wp-kaliedo.php` – plugin entry; loads `build/build.php` and registers the blocks.
- `packages/blocks/src/<block>/` – one folder per block.
- `build/` – generated output, not committed. Cleared before `build` and `dev`.

`packages/` is a fixed `wp-build` convention: each subfolder is a package. All blocks
share the `blocks` package, so they are bundled into one script and one stylesheet,
both with the handle `wp-kaliedo-blocks`.

## Adding a block

1. Create `packages/blocks/src/<block>/` with `block.json`, `index.ts`, `edit.tsx`
   and, as needed, `render.php` and `style.scss`. `kaliedo/` is a working example.
2. In `block.json`, set a unique `name`, and use `wp-kaliedo-blocks` for
   `editorScript` and `style` (not `file:` paths).
3. Add `import './<block>';` to `src/index.ts`.
4. If it has styles, add `@use "./<block>/style" as <block>;` to `src/style.scss`.

PHP registration is automatic. Only `block.json` and PHP files are copied to the
build; add other static files to `wpCopyFiles` in `packages/blocks/package.json`.
