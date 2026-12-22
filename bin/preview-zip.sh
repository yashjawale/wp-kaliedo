#!/usr/bin/env bash
# Zips the built plugin for a WordPress Playground preview.
#
# Usage: bin/preview-zip.sh <output.zip>
#
# Only the files WordPress needs go in, with the wp-kaliedo folder at the root of the zip.
# Run `npm run build` first.
set -euo pipefail

output="$(realpath -m "$1")"
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT

mkdir -p "$stage/wp-kaliedo" "$(dirname "$output")"
cp -r wp-kaliedo.php includes build "$stage/wp-kaliedo/"
rm -f "$output"
(cd "$stage" && zip --quiet --recurse-paths "$output" wp-kaliedo)
