# AGENTS.md

Guidelines for working on WP Kaliedo. See [README.md](README.md) for the project
layout and how to add a block.

## General

- Keep the code simple and easy to understand and review.
- Follow the [WordPress Coding Standards](https://developer.wordpress.org/coding-standards/wordpress-coding-standards/)
  for PHP, JavaScript, CSS and HTML.
- Prefer TypeScript (`.ts` / `.tsx`) over JavaScript.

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
