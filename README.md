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

## Testing

```bash
npm run test:unit    # Vitest and Testing Library, no WordPress needed
npm run test:php     # PHPUnit in a wp-env container (needs composer install and npm run build)
npm run test:e2e     # Playwright in the block editor (needs npm run build)
npm test             # all of the above
```

- Unit tests are `*.test.ts(x)` files next to the code they test.
- PHP and end-to-end tests run against a separate wp-env site on
  http://localhost:8889, configured in `.wp-env.test.json`. It is separate from the
  development site on port 8888, and it is started automatically by `test:e2e`.
  To start it yourself, run `npm run env -- start --config=.wp-env.test.json`. It needs
  Docker.
- PHP tests are in `test/php/`: settings, storing the images, the REST API and the front
  end swap (some use GD to make test images, and skip without it). End-to-end tests are in `test/e2e/specs/`. The end-to-end
  tests use the `@wordpress/e2e-test-utils-playwright` helpers (`admin`, `editor`).
- Playwright downloads its browsers on the first `test:e2e` run. Reports and traces
  go to `artifacts/`.

## Layout

- `wp-kaliedo.php` – plugin entry; loads `build/build.php`, registers the blocks and loads `includes/`.
- `includes/` – PHP for the settings page, storing the rendered images, the REST API, the
  editor and the front end.
- `packages/kaliedo-blocks/src/<block>/` – one folder per block.
- `test/` – test setup, PHP tests and end-to-end tests.
- `build/` – generated output, not committed. Cleared before `build` and `dev`.

`packages/` is a fixed `wp-build` convention: each subfolder is a package. All blocks
share the `kaliedo-blocks` package, so they are bundled into one script and one stylesheet,
both with the handle `wp-kaliedo-kaliedo-blocks`. Do not name a package after a
`@wordpress/*` package (such as `blocks`): `wp-build` would treat its styles as that
package's and register a broken style dependency.

## Kaliedo block

`wp-kaliedo/kaliedo` turns an image, or a built-in pattern, into a kaleidoscope, ported from
[kaliedo-css](https://github.com/yashjawale/kaliedo-css). It is a static block (no PHP
rendering): add content inside it to use it as a background, or leave it empty and set
a height or aspect ratio to use it as an image. Controls:

- Source: a built-in pattern (the default for new blocks) or an image. Patterns are CSS
  gradients in the tint colors (aurora, ripples, rings, dots, checkerboard). They are not SVG
  images because WordPress strips `data:` URLs from saved block styles for users without
  `unfiltered_html`.
- Pattern: radial, vertical, horizontal or slanted; mirrored stripes; diamond size (radial).
- Image (when the source is an image): replace, focal point, alternative text.
- Glass effect: rippled glass on or off, glass strength.
- Four tint colors.
- Block supports: wide and full alignment, margin, padding, minimum height, aspect ratio, border radius.

### Render image

Appearance → Kaliedo has a **Render image** checkbox (option `wp_kaliedo_render_image`).
When it is on, the front end swaps the CSS layers of each Kaliedo block for a regular
`<img>` with `srcset` (480, 960 and 1440 px), which is lighter for low-end devices. The
editor and the saved markup still use CSS.

The images are drawn **in the browser**, so the server needs no image library:

1. The editor shows the CSS version as before. When a save has finished,
   `render/index.tsx` finds the Kaliedo blocks and asks the server
   (`POST /wp-kaliedo/v1/images/status`) which ones are missing images. While it draws
   them, a notice says so and the browser asks before the page is left
   (`render/progress.ts`).
2. For each of those, `render/browser.ts` loads the image and hands its pixels to a
   worker (`render/worker.ts`), so the editor does not freeze. There `render/encode.ts`
   draws the effect (`render/draw.ts`, on plain pixel arrays, so it is unit tested
   without a browser), scales it to every size and encodes it as WebP, or JPEG where the
   browser cannot (Safari). Without a usable worker, such as when a security policy
   blocks it, the same code runs on the page.
3. It sends the images (`POST /wp-kaliedo/v1/images`, base64 in JSON). `includes/rest.php`
   checks the user (`upload_files`), that the setting is on, and that each image is the
   right type and size, then `includes/images.php` stores them.
4. The files go to `uploads/wp-kaliedo/<attachment id>/<hash>-<width>.webp`, and are
   removed when the image is deleted from the media library. Built-in patterns
   (`render/backdrop.ts` draws them like the gradients in `backdrops.ts`, so keep the two
   in step) go to `uploads/wp-kaliedo/patterns/`, where identical blocks share files.
   Files are never overwritten. The front end
   (`includes/frontend.php`) uses them when all sizes exist, and the CSS otherwise.

- The hash covers the image, the attributes that change the picture and
  `WP_KALIEDO_RENDER_VERSION`. **Bump that constant when a change to `render/` changes
  the picture**, or sites keep serving old images. The images then need rendering again.
- Content saved before the setting was turned on, or saved without the post editor, has
  no images and keeps using CSS. **Render existing images** on the settings page draws
  them: `GET /wp-kaliedo/v1/images/missing` (administrators only) searches posts, pages,
  templates, patterns and block widgets, ten posts at a time, and `render/existing.ts`
  draws what it finds. Blocks that are only in theme files are not searched. Other old
  files are not deleted.
- While the image loads, the block shows tint 4, its base color. The image has no
  `loading` attribute: WordPress adds them, and leaves the first images eager.
- It is an approximation of `style.scss`: glass lights, sharpening and glints are left
  out, stripe patterns are drawn 16:9 and cropped to the block, and the diamond size and
  ripple scale with the width of the block instead of staying fixed in pixels. Built-in
  patterns are sized for the width a picture is usually shown at (1080 px radial, 720 px
  stripes), so they look smaller or larger than the CSS in much narrower or wider blocks.
- Tints can be any CSS color the browser can read. A `var()` color cannot be read while
  drawing, so the image uses the default tint instead.
- Images from outside the media library are not drawn and keep using CSS. The browser has
  to be able to read the image's pixels, so images served from another origin without
  CORS headers cannot be drawn: the editor shows a notice.
- `includes/frontend.php` finds the background in the saved markup with a regular
  expression. `save.test.tsx` checks that markup, so a change to `save.tsx` that breaks
  it fails a test, and in debug mode the front end raises a notice.
- When you add a block attribute, list it in `wp_kaliedo_picture_attr_names()` if it
  changes the picture. A PHP test fails until every attribute in `block.json` is sorted.
  `IMAGE_WIDTHS` in `draw.ts` and `wp_kaliedo_image_widths()` have to match, which a test checks.
- The worker is built on its own as `build/modules/kaliedo-blocks/render-worker.min.js`
  (`wpScriptModuleExports` in the package's `package.json`), and `includes/editor.php`
  tells the editor where it is. It cannot use `@wordpress/*` packages.

## Adding a block

1. Create `packages/kaliedo-blocks/src/<block>/` with `block.json`, `index.ts`, `edit.tsx`
   and, as needed, `render.php` and `style.scss`. `kaliedo/` is a working example.
2. In `block.json`, set a unique `name`, and use `wp-kaliedo-kaliedo-blocks` for
   `editorScript` and `style` (not `file:` paths).
3. Add `import './<block>';` to `src/index.ts`.
4. If it has styles, add `@use "./<block>/style" as <block>;` to `src/style.scss`.

PHP registration is automatic. Only `block.json` and PHP files are copied to the
build; add other static files to `wpCopyFiles` in `packages/kaliedo-blocks/package.json`.
