#!/usr/bin/env bash
# Rebrands the Kiwi Browser source tree to your own brand.
# Run from the repository root:  bash mybrowser/branding/rebrand.sh [--dry-run]
# Commit the result on its own branch so you can review the diff before building.
set -euo pipefail
DRY=0; [[ "${1:-}" == "--dry-run" ]] && DRY=1
HERE="$(cd "$(dirname "$0")" && pwd)"
source "$HERE/brand.env"
ROOT="$(cd "$HERE/../.." && pwd)"
cd "$ROOT"

# Android-facing places where the Kiwi name and package appear.
SCOPE=(chrome/android chrome/app/resources chrome/browser/ui/android components/strings .build)
EXCLUDE='(/test/|/javatests/|/third_party/|\.png$|\.webp$|\.jar$)'

echo "▶ Scanning for Kiwi branding in: ${SCOPE[*]}"
mapfile -t FILES < <(grep -rIl -E "Kiwi Browser|Kiwi|$OLD_PACKAGE" "${SCOPE[@]}" 2>/dev/null | grep -Ev "$EXCLUDE" || true)
echo "  ${#FILES[@]} file(s) contain Kiwi branding"
if (( DRY )); then printf '  %s\n' "${FILES[@]}"; exit 0; fi

for f in "${FILES[@]}"; do
  sed -i \
    -e "s/$OLD_PACKAGE/$NEW_PACKAGE/g" \
    -e "s/Kiwi Browser/$BRAND_NAME/g" \
    -e "s/>Kiwi</>$BRAND_SHORT</g" \
    -e "s/\"Kiwi\"/\"$BRAND_SHORT\"/g" \
    "$f"
done

# Signing identity used by the GitHub Actions build
sed -i "s/cn=Kiwi Browser (unverified)/cn=$BRAND_NAME (unverified)/; s/o=Kiwi Browser/o=$BRAND_NAME/" .github/workflows/build_apk.yml || true

# App icon: render the MyKiwi logo into every Android launcher density (needs ImageMagick + librsvg).
if command -v convert >/dev/null; then
  for pair in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
    d="${pair%%:*}"; s="${pair##*:}"
    for dir in chrome/android/java/res_chromium_base/mipmap-$d chrome/android/java/res_chromium/mipmap-$d; do
      [[ -d "$dir" ]] || continue
      for icon in "$dir"/app_icon.png "$dir"/layered_app_icon.png "$dir"/layered_app_icon_background.png; do
        [[ -f "$icon" ]] && convert -background none -resize "${s}x${s}" mybrowser/site/logo.svg "$icon"
      done
    done
  done
  echo "▶ Launcher icons replaced"
else
  echo "⚠ ImageMagick not found: install it (apt install imagemagick librsvg2-bin) to replace launcher icons"
fi

# Theme colours (toolbar, splash background)
for f in $(grep -rIl -E 'name="(default_primary_color|light_active_color|default_bg_color)"' chrome/android/java/res 2>/dev/null || true); do
  sed -i -E "s#(<color name=\"default_primary_color\">)[^<]*#\1$PRIMARY_COLOR#; s#(<color name=\"light_active_color\">)[^<]*#\1$ACCENT_COLOR#" "$f"
done

echo "✅ Rebranded to $BRAND_NAME ($NEW_PACKAGE). Review with: git diff --stat"
