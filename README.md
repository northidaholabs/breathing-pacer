# Breathing pacer

A breathing pacer for children, built with autistic children in mind. A shape (by default a silly animal) rises on the in-breath and falls on the out-breath. Dots along the top show how many breaths are left.

Live at https://breathe.northidaholabs.com. There is also an Android app built from the same files (`native/`). It has not been tested with children yet.

## Run it

Any static file server works. There is no build step.

```bash
python3 -m http.server 5190
```

Then open http://localhost:5190.

## Files

- `index.html`: the child screen, the Grown-ups gate and the Grown-ups screen
- `app.js`: timing, the pacer, sound, settings, the gate
- `styles.css`: five palettes (light, dark, warm, soft, sky) and the layout
- `animals3d.js`: the six animals in 3D, with Three.js bundled in `vendor/` (MIT, licence alongside)
- `sw.js`: offline support after the first visit
- `guide.html`, `card.html`, `privacy.html`: printable guide, picture card and data statement (`pages.css` styles them)
- `3d.html`, `3d.js`: test page for the 3D animals (not linked from the pacer)
- `native/`: the Android app (Capacitor), its store listing draft and graphics

## Releasing the website

Pushing to `main` publishes it (GitHub Pages). Before each release:

1. Bump `CACHE` in `sw.js` (for example `breathing-pacer-v12` to `v13`).
2. Bump `?v=` to the same number on `styles.css` and `app.js` in `index.html`, and on the `animals3d.js` imports in `app.js` and `3d.js`. This makes a page always load files from its own release.
3. Pull first: other agents also merge to `main`.

## How it behaves

- Pace defaults to 10 breaths a minute, with age presets of 12, 10 and 9. A grown-up can set 7 to 14, or a slightly faster start that eases down.
- Sessions are counted in breaths (default 5), not minutes. No breath holds; a short settle at the bottom of each breath.
- Only the shape moves. Still mode (or the device's reduced-motion setting) swaps movement for a fade with an arrow.
- A tap never stops a session by accident. Only the stop button or Escape does.
- Sound starts on; the speaker button turns it off. Calm sound is one soft sine tone. Fun sound is a slide whistle with the breath, a bloop as each breath lands, a short tune at the end, and each animal's own noise. All made on the device, with a hard volume ceiling.
- Stars: each finished breath turns its dot into a star, and at the end the animal smiles and stars pop out. Nothing is counted or kept between sessions.
- No rewards, streaks, scores, accounts, analytics or requests to other sites. Settings live in local storage on the device.

## What grown-ups can choose

- Quick setups: Quiet, Standard, Fun (the default for new visitors) and More to see and hear. Quiet and Standard use a plain circle, one colour and no stars.
- Shapes: circle, balloon, rocket, whale, moon, six animals (frog, cat, puffer fish, penguin, bunny, monster) or the child's own picture (cropped in the browser, kept on the device, never in a link). The child can pick from two to four on their screen.
- Animals in 3D: flat or 3D, and whether the child gets a 3D button. Each animal shows the breath its own way (the frog's throat fills, the puffer fish puffs up, the penguin lifts its flippers, the cat's ears perk up, the bunny's cheeks fill, the monster's arms float up). 3D works only for the animals moving up and down, not still mode or the path pacers. The 3D code loads the first time it is used.
- Press and hold: the child drives the shape at their own speed, with no clock.
- Path pacers: figure of eight, or a traced hand outline.
- Colours, palettes, a companion that breathes along, a first-then picture strip, a shrinking-circle timer, the voice saying "In" and "Out" (on-device voices only).
- Preset links: settings in the part of the address after #, checked on load. A link never changes whether sound is on.
- An optional per-day count of finished sessions, shown only to grown-ups.
- The Grown-ups screen opens after a 3-second press and hold. On the website it ends with an optional "Support this app" tip link; the Android app has no such link (Google Play payment rules).

Deliberately not built: anything using a microphone, sensors, accounts or sync.

## Android app

`native/` wraps these same web files with Capacitor. A change to the web files reaches the app on its next build. In the app only:

- A soft vibration as each breath starts (a setting under Grown-ups, shown only in the app).
- The screen stays on during a session.
- The back button closes Grown-ups before it leaves the app.
- Shared setup links point at breathe.northidaholabs.com.
- No internet permission and no cloud backup, so nothing leaves the phone.
- No support link and its own privacy page (`native/privacy-app.html`). The build checks that no Stripe link ships.

Build (needs Java 21 and the Android SDK; on this Mac: `brew install openjdk@21`, SDK in `~/Library/Android/sdk`):

```bash
cd native && npm install && npm run sync
cd android && JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home ./gradlew bundleRelease
```

The bundle lands in `native/android/app/build/outputs/bundle/release/`. It is signed with the upload key when `~/.android-keys/breathing-pacer.properties` exists (the key and its password stay outside the repo; the password is also in the macOS Keychain as "breathing-pacer Android upload key"). Bump `versionCode` in `native/android/app/build.gradle` for each upload to Play. App id: `com.northidaholabs.breathe` (permanent once published). Icons come from `native/assets/` via `npx capacitor-assets generate --android`. The store listing draft is `native/store/listing.md`.

On the Android emulator the start screen shows ghost copies of the top bar near the side columns. A build with GPU drawing turned off did not show them in four cold starts, so it is in GPU drawing. Whether real phones show it is not known: check one before release.

## Not done yet

- Not tried on a real phone, iPad or older Chromebook.
- The sounds, the voice option and offline use have not been checked on real devices.
- Privacy and health wording should get a lawyer's look.
