# AGENTS.md

Guidelines for working on WP Kaliedo. See [README.md](README.md) for the project
layout and how to add a block.

## General

- Keep the code simple and easy to understand and review.
- Follow the [WordPress Coding Standards](https://developer.wordpress.org/coding-standards/wordpress-coding-standards/)
  for PHP, JavaScript, CSS and HTML.
- Prefer TypeScript (`.ts` / `.tsx`) over JavaScript.

## PHP structure

See "Adding a PHP feature" in [README.md](README.md) for the steps.

- Put PHP code in classes in `includes/classes/`, in the `WP_Kaliedo\Classes` namespace,
  not in loose functions. Each feature is a singleton (`use Singleton;`) that adds its hooks
  in a protected `init()`, and `Plugin::init()` starts it.
- A feature made of more than one class gets its own folder and namespace, such as
  `rendered-images/`. The folder's entry class, named after the feature, starts the others.
- Name files after their classes so the autoloader finds them: `Some_Feature` is in
  `class-some-feature.php`, and a trait in `trait-*.php`. Do not add `require_once` calls.
- Helpers without hooks or state are plain classes with static methods, such as `Image_Usage`.
- Put PHP tests in `test/php/`, which mirrors `includes/`: the test of
  `includes/classes/rendered-images/class-cleanup.php` is
  `test/php/classes/rendered-images/class-wp-kaliedo-cleanup-test.php`.

## UI

- If React is needed, import it through `@wordpress/element`, not `react`.
- Use `@wordpress/components` for UI elements.
- For non-reactive UIs (such as server-rendered PHP), use the components WordPress
  provides, for example the Settings API, `WP_List_Table`, `submit_button()`,
  `wp_admin_notice()` and core admin CSS classes.
- Do not write custom styles or components unless needed.

## Comments

- Every file needs a file-level docblock.
- Every function, class and method needs its own docblock.
- Add inline comments wherever they help the reader.
- A linter ignore comment must state why the rule is disabled, in the same comment:

  ```ts
  // eslint-disable-next-line no-console -- Reason the rule is disabled here.
  ```

  ```php
  // phpcs:ignore Standard.Category.Sniff.ErrorCode -- Reason the rule is disabled here.
  ```

## Checks

Run these before finishing a change:

```bash
npm run typecheck
npm run lint      # TypeScript, JavaScript and SCSS
composer lint     # PHP coding standards
composer analyse  # PHP static analysis (PHPStan)
npm run build
```

`npm run format` and `composer format` fix most formatting problems.
