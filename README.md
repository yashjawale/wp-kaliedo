# WP Kaliedo

A WordPress plugin providing blocks, built with
[`@wordpress/build`](https://www.npmjs.com/package/@wordpress/build) (`wp-build`).

## Try it

<a href="https://playground.wordpress.net/?blueprint-url=https://raw.githubusercontent.com/yashjawale/wp-kaliedo/main/.github/blueprint.json">
  <img src="https://raw.githubusercontent.com/adamziel/playground-preview/refs/heads/trunk/assets/playground-preview-button.svg" alt="Try in WordPress Playground" width="220" height="57">
</a>

Opens a throwaway WordPress in your browser with the plugin from `main` active and the
block editor ready. Nothing to install; close the tab and it is gone.

Every pull request gets a comment with its own **Preview in WordPress Playground**
button, which runs the changes of that pull request. These previews use the
[Playground PR preview action](https://github.com/WordPress/action-wp-playground-pr-preview):
`.github/workflows/pr-preview-build.yml` builds the plugin zip with `bin/preview-zip.sh`,
and `.github/workflows/pr-preview-publish.yml` uploads it to the `ci-artifacts` prerelease
and posts the comment. It also works for pull requests from forks, and the zips of old
commits are pruned automatically. Both workflows must use the same action version.

The preview of `main` is separate, as the action only handles pull requests.
`.github/workflows/playground-main.yml` publishes the zip, with `.github/blueprint.json`,
to the `playground-main` branch, which the button above installs from. It is a zip fetched
from `raw.githubusercontent.com`, not a `git:directory` resource, as that goes through
Playground's CORS proxy, which can fail with "Failed to fetch".

## Development

Requires Node 24.18+ and npm 11.18+, PHP and Composer (for PHP linting), and Docker
for the local WordPress environment. With nvm, `nvm install` sets up the version in
`.nvmrc`.

```bash
npm install
composer install
npm run build        # or: npm run dev (watch mode)
npm run typecheck    # wp-build strips types without checking them
npm run plugin-zip   # build, then wp-kaliedo.zip: the plugin to install on a site
npm run env start    # http://localhost:8888 (admin / password)
```

## Linting

`npm install` also sets up a Git pre-commit hook (Husky) that runs Prettier, ESLint,
Stylelint and PHP_CodeSniffer on the staged files. Skip it in an emergency with
`git commit --no-verify`: CI runs the same checks on the whole project.

```bash
npm run lint         # ESLint (TS/JS) and Stylelint (SCSS)
npm run format       # format with Prettier
composer lint        # PHP_CodeSniffer: WordPress standards, PHP 7.4+ compatibility
composer format      # fix PHP problems automatically
composer analyse     # PHPStan (level 8) on wp-kaliedo.php and includes/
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
- PHP tests are in `test/php/`, in the same folders as the code they test in `includes/`,
  and end-to-end tests in `test/e2e/specs/`. The end-to-end tests use the
  `@wordpress/e2e-test-utils-playwright` helpers (`admin`, `editor`).
- Playwright downloads its browsers on the first `test:e2e` run. Reports and traces
  go to `artifacts/`.

## Layout

- `wp-kaliedo.php` – plugin entry; loads `build/build.php` and starts the plugin.
- `includes/` – the PHP, loaded by `helpers/autoloader.php`.
    - `classes/` – the features, in the `WP_Kaliedo\Classes` namespace, each a singleton
      that adds its hooks in `init()`. `class-plugin.php` starts them.
        - `class-blocks.php` registers the blocks.
        - `rendered-images/` – the PHP side of the **Render image** button, in the
          `WP_Kaliedo\Classes\Rendered_Images` namespace. `class-rendered-images.php` registers
          the meta key that marks the images and starts the rest: `class-style-url.php` tells
          the editor where the block's stylesheet is, `class-image-sizes.php` sets `sizes` on
          the front end, and `class-cleanup.php` (with `class-image-usage.php`) deletes images
          that are no longer used.
    - `traits/` – the `Singleton` trait, in the `WP_Kaliedo\Traits` namespace.
- `packages/kaliedo-blocks/src/<block>/` – one folder per block. Inside, `index.ts`, `edit.tsx`
  and `save.tsx` register the block, `components/` has the pieces the editor and saved
  views share, `lib/` has types, constants and helpers, `render/` makes the rendered
  image, and `featured-image/` is the dialog of the Featured image panel. Tests sit next to
  the code they test.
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
  gradients in the block's colors (aurora, ripples, rings, dots, checkerboard). They are not SVG
  images because WordPress strips `data:` URLs from saved block styles for users without
  `unfiltered_html`.
- Pattern: radial, vertical, horizontal or slanted; diamond size (radial). For stripes: the
  number of stripes, which can be fitted so that
  whole, equal stripes fill the block; a see-through gap between them, which is white in a featured image; mirrored stripes; stripe offset, which moves alternate stripes apart
  along their length; and stripe shadow and its style, around or inside alternate stripes,
  on one side of them, or on one side of every stripe.
- Image (when the source is an image): replace, focal point, alternative text.
- Glass effect: textured glass, off by default. Turning it on shows the style (rippled,
  frosted, hammered or streaked, see `lib/glass.ts`), distortion, ripple size, frost, glints,
  light reflections, pattern variation and tint. A style sets the sliders. Blocks with other
  than the usual glass get an SVG filter of their own (`components/glass-filter.tsx`).
- Colors, in the Styles tab with the other color settings: primary, secondary, accent and
  background. They are saved as the `primaryColor`, `secondaryColor`, `accentColor` and
  `backgroundColor` attributes.
- Duotone, in the Filters panel of the Styles tab: core's own duotone support, so it offers
  the theme's duotone presets and custom colors. It colors the picture only, not the
  content inside the block (see "Duotone" below).
- Block supports: wide and full alignment, margin, padding, minimum height, aspect ratio,
  border (color, radius, style, width), shadow, text and link color, and typography (font
  size, font family, line height, text alignment). The text and typography settings are
  inherited by the content inside the block. There is no background color support, as the
  block's own Background color uses that attribute name, and no layout support, as it
  would apply to the background layers too.

### Adding a setting

The block and the featured image dialog share their attributes and controls, so a setting
is added once and shows up in both:

1. Add the attribute, with its default, to `block.json`, and its type to `lib/types.ts`.
   A featured image saves every attribute in `block.json` except those listed in
   `featured-image/look.ts`.
2. Make it change the picture: a CSS custom property in `getStyle()` (`lib/utils.ts`), or
   the markup in `components/background.tsx`.
3. Add its control to a group in `components/look-controls.tsx`, which the block's sidebar
   and the dialog both use.

### Duotone

`block.json` turns on `supports.filter.duotone` and points `selectors.filter.duotone` at
`.wp-block-wp-kaliedo-kaliedo__visual`, so core adds the SVG filter and the CSS, in the
editor and on the front end. The filter cannot go on the background, as that already has the
glass filter (core's rule would replace it), or on the block, as the content would change
color too. So `components/visual.tsx` puts the picture in a `__visual` element when the block
has a duotone, and in nothing otherwise.

A duotone is applied live, on top of the CSS effect or of the rendered image, and is not part
of the rendered image. Changing it does not remove the rendered image.

A featured image is a flat file, so its duotone is part of it (see "Featured image").

### Rendered image

The **Render image** button in the block inspector turns the effect into a regular image,
which is easier on low-end devices. The image goes to the Media Library, and the block
saves it (`renderedId`, `renderedUrl`) as an `<img>` in place of the CSS layers.

- `render/capture.tsx` puts the block's own markup and stylesheet inside an SVG, has the
  browser draw it onto a canvas and encodes it as WebP: 1440 px square for radial, 16:9
  for stripes. Nothing copies the effect, so the image follows `style.scss`.
- `render/controls.tsx` uploads it. WordPress makes the smaller sizes and adds `srcset`
  by itself; `includes/classes/rendered-images/class-image-sizes.php` only sets `sizes`.
- Changing how the block looks removes the image from the block, as it would be out of
  date, and the button is back.
- Rendered images that nothing shows any more are deleted when the post is saved or
  deleted for good (`includes/classes/rendered-images/class-cleanup.php`). Other files are
  never touched. They are deleted at the end of the request, so an image that is made the
  featured image in the same save is kept. Revisions do not count, so restoring an old one
  can show a missing image, as can undoing past a save.
- A rendered image can be used as a featured image. Choose it from the Media Library as
  with any image: it counts as used, so it is not deleted. It is 1440 px square for radial
  and 16:9 for stripes, in WebP, which not every site that previews links accepts. To make
  a featured image without a block, see below.
- Deleting the image from the Media Library leaves the block with a broken image. Choose
  **Use CSS effect** in the inspector, then render again.
- **Safari, and every browser on iOS, cannot render**, as it can draw the SVG black or at
  the wrong size.
- A picture has one shape: stripes are cropped to the block, and the diamonds, ripple and
  built-in patterns are sized for the width a picture is usually shown at (1080 px radial,
  720 px stripes), so they look smaller or larger than the CSS in much narrower or wider
  blocks.
- Colors can be any CSS color, except `var()`: the SVG cannot reach the theme's
  variables, so the image uses the default color instead.
- The browser has to be able to read the source image's pixels, so images served from
  another origin without CORS headers cannot be rendered.

### Featured image

The Featured image panel of the post editor has a **Create with Kaliedo** link under
**Set featured image**. It opens a dialog with a live preview and the main settings: the
source (a pattern or an image), the direction, the glass, the four colors, an optional
duotone and a **Shuffle** button. **Set as featured image** draws the picture, adds it to the Media
Library and makes it the featured image. No block is needed in the post.

- `featured-image/index.tsx` adds the link by wrapping the panel with the
  `editor.PostFeaturedImage` filter, so it is only in the post editor. Users who cannot
  upload files do not see it.
- `featured-image/dialog.tsx` shows the same SVG that the image is made from
  (`render/capture.tsx`), so the preview is what is saved, and uploads it with the same
  code as a rendered image.
- The image is a 2400 × 1260 JPEG, twice the 1200 × 630 shape link previews use, so it is
  sharp where a theme shows it wide on a high-density screen. The pattern does not matter.
  The diamonds, ripple and patterns are sized as in a block 800 px wide. The effect is laid
  out 16 px past each side and cropped, as the block does, to hide the ragged edge of the
  glass.
- The settings are stored with the image (`_wp_kaliedo_attributes`, see
  `includes/classes/rendered-images/class-rendered-images.php`), so the link becomes
  **Edit Kaliedo image** and the dialog opens with them. Saving makes a new image. The old
  one is a rendered image like any other, so it is deleted once nothing uses it.
- The duotone is picked with core's `DuotonePicker`, with the theme's presets. It is a
  filter in the same SVG (`components/duotone-filter.tsx`, as core makes it) on the
  element that holds the picture, so it comes after the ripple of the glass, as in a
  block. Only a block's featured image has it baked in: `Picture.duotone` is `false` for
  a block's rendered image, as core applies the duotone of a block live. It is stored
  with the other settings as `duotone`, as a list of colors. A color that is written
  as `var()` cannot be read inside the SVG, so the picture has no duotone then.
- It has the same limits as a rendered image. In Safari the link is replaced by a note
  that it cannot make images.

## Adding a PHP feature

Each feature of the plugin is a singleton class in `includes/classes/`, in the
`WP_Kaliedo\Classes` namespace. `get_instance()` creates it the first time, which runs its
`init()` method. `includes/classes/class-plugin.php` starts them.

1. Create `includes/classes/class-<feature>.php` with the class. The autoloader finds it
   from its name: `WP_Kaliedo\Classes\Some_Feature` is in `class-some-feature.php`. Give the
   file a docblock, the class and every method a docblock, `use Singleton;` (import
   `WP_Kaliedo\Traits\Singleton`) and a protected `init()` method that calls `add_action()`
   and `add_filter()`. `rendered-images/class-image-sizes.php` is a small example.
2. Add `<Feature>::get_instance();` to `Plugin::init()`.
3. Add a test in the matching folder of `test/php/` (`test/php/classes/` for
   `includes/classes/`) that checks what the feature does.

A feature made of more than one class gets a folder, as `rendered-images/` does. A deeper
namespace is a folder, so `WP_Kaliedo\Classes\Some_Feature\Some_Part` is in
`includes/classes/some-feature/class-some-part.php`. The folder's entry class, named after
the feature (`class-some-feature.php`), starts the other classes in its `init()`, and
`Plugin::init()` starts only the entry class.

Helpers that have no hooks and no state, such as `Image_Usage`, are plain classes with
static methods.

## Adding a block

1. Create `packages/kaliedo-blocks/src/<block>/` with `block.json`, `index.ts`, `edit.tsx`
   and, as needed, `render.php` and `style.scss`. `kaliedo/` is a working example.
2. In `block.json`, set a unique `name`, set `category` to `wp-kaliedo` (registered by
   `includes/classes/class-blocks.php`), and use `wp-kaliedo-kaliedo-blocks` for `editorScript` and
   `style` (not `file:` paths).
3. Add `import './<block>';` to `src/index.ts`.
4. If it has styles, add `@use "./<block>/style" as <block>;` to `src/style.scss`.

PHP registration is automatic. Only `block.json` and PHP files are copied to the
build; add other static files to `wpCopyFiles` in `packages/kaliedo-blocks/package.json`.
