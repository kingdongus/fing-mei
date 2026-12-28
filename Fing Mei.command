#!/bin/zsh
set -eu
cd "${0:A:h}"
if [[ ! -x node_modules/.bin/tsc ]]; then npm ci; fi
npm run build
app="$PWD/dist/Fing Mei.app"
mkdir -p "$app/Contents/"{MacOS,Resources}
node desktop/pack.mjs > "$app/Contents/Resources/pet.html"
cat > "$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>FingMei</string>
<key>CFBundleIdentifier</key><string>garden.fingmei.desktop</string>
<key>CFBundleName</key><string>Fing Mei</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>LSUIElement</key><true/>
</dict></plist>
PLIST
xcrun swiftc desktop/main.swift -o "$app/Contents/MacOS/FingMei"
open "$app"
