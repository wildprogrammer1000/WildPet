#!/bin/bash
# Xcode uses the signed-in team's cloud-managed Developer ID Application.
set -euo pipefail
action=${1:?Usage: notarize-mac.sh submit|export arm64|x86_64 [source.app]}
arch=${2:?Missing architecture}
case "$arch" in
  arm64) root=src-tauri/target ;;
  x86_64) root=src-tauri/target/x86_64-apple-darwin ;;
  *) exit 2 ;;
esac
dir="$PWD/dist-release/notary/$arch"
archive="$dir/WildPet.xcarchive"
if [[ "$action" == submit ]]; then
  source_app=${3:-"$root/release/bundle/macos/WildPet.app"}
  test "$(lipo -archs "$source_app/Contents/MacOS/wildpet")" = "$arch"
  if [[ -e "$archive" ]]; then echo "Archive already exists: $archive" >&2; exit 1; fi
  app="$archive/Products/Applications/WildPet.app"
  mkdir -p "$archive/Products/Applications"
  ditto "$source_app" "$app"
  codesign --force --options runtime --sign "${APPLE_DEVELOPMENT_IDENTITY:-Apple Development}" "$app"
  python3 - "$archive" "$arch" "$dir/options.plist" <<'PY'
import datetime, pathlib, plistlib, subprocess, sys
archive, arch, options = sys.argv[1:]
app = pathlib.Path(archive) / 'Products/Applications/WildPet.app'
info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
if info['CFBundleIdentifier'] != 'com.seungjuh.wildpet':
    raise ValueError('Expected WildPet')
signature = subprocess.check_output(['codesign','-dv','--verbose=4',app], stderr=subprocess.STDOUT, text=True)
def read(key):
    return next(line.split('=',1)[1] for line in signature.splitlines() if line.startswith(key+'='))
team = read('TeamIdentifier')
props = {k: info[k] for k in ('CFBundleIdentifier','CFBundleShortVersionString','CFBundleVersion')}
props.update(ApplicationPath='Applications/WildPet.app', Architectures=[arch],
             SigningIdentity=read('Authority'), Team=team)
manifest = dict(ApplicationProperties=props, ArchiveVersion=2, Name='WildPet',
                SchemeName='WildPet', CreationDate=datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None))
(pathlib.Path(archive) / 'Info.plist').write_bytes(plistlib.dumps(manifest))
pathlib.Path(options).write_bytes(plistlib.dumps(dict(method='developer-id', destination='upload',
                                                   signingStyle='automatic', teamID=team)))
PY
  xcodebuild -exportArchive -archivePath "$archive" -exportOptionsPlist "$dir/options.plist" \
    -exportPath "$dir/upload" -allowProvisioningUpdates
elif [[ "$action" == export ]]; then
  xcodebuild -exportNotarizedApp -archivePath "$archive" -exportPath "$dir/export"
  app="$dir/export/WildPet.app"
  codesign --verify --strict --deep "$app"
  xcrun stapler validate "$app"
  spctl --assess --type execute --verbose=4 "$app"
  test "$(lipo -archs "$app/Contents/MacOS/wildpet")" = "$arch"
  ln -s /Applications "$dir/export/Applications"
  dmg="$dir/WildPet-macos-$arch.dmg"
  hdiutil create -volname WildPet -srcfolder "$dir/export" -format UDZO "$dmg"
  hdiutil verify "$dmg" >/dev/null
else
  exit 2
fi
