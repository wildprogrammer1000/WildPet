#!/bin/bash
# Run on Apple Silicon after building both .app targets (see README).
set -euo pipefail
mkdir -p dist-release
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
for arch in arm64 x86_64; do
  root=src-tauri/target
  if [[ $arch == x86_64 ]]; then root=$root/x86_64-apple-darwin; fi
  dir=$stage/$arch
  app=$dir/WildPet.app
  mkdir "$dir"
  ditto "$root/release/bundle/macos/WildPet.app" "$app"
  test "$(lipo -archs "$app/Contents/MacOS/wildpet")" = "$arch"
  codesign --force --sign - "$app"
  codesign --verify --strict --deep "$app"
  ln -s /Applications "$dir/Applications"
  dmg="dist-release/WildPet-macos-$arch.dmg"
  hdiutil create -ov -volname WildPet -srcfolder "$dir" -format UDZO "$dmg"
  hdiutil verify "$dmg" >/dev/null
done
