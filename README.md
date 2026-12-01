# WP Kaliedo

A WordPress plugin providing blocks, built with
[`@wordpress/build`](https://www.npmjs.com/package/@wordpress/build) (`wp-build`).

## Development

Requires Node 22.13+, and Docker for the local WordPress environment.

```bash
npm install
npm run build        # or: npm run dev (watch mode)
npm run typecheck    # wp-build strips types without checking them
npm run env start    # http://localhost:8888 (admin / password)
```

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
