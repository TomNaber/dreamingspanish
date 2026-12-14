# Dreaming Spanish TV

This is an unofficial, independent community project. It is not affiliated with,
endorsed by, or sponsored by Dreaming Spanish or Dreaming. All third-party names
and trademarks belong to their respective owners. Using this app requires your
own access to the Dreaming Spanish service.

Dreaming Spanish TV is a small Android TV app that opens the Dreaming Spanish web app in a fullscreen native `WebView`.

It starts at:

```text
https://app.dreaming.com/spanish/browse?sort=easy&hide-watched=true
```

The app is built for TV remote navigation. It forces a desktop-style viewport, keeps the left menu visible, makes video cards easier to select, hides distracting watch-page sections, and adds TV-friendly controls for fullscreen playback, pause/play, quality selection, refresh, autoplay settings, and session reset.

This app was built with AI assistance.

The source code is available under the [MIT License](LICENSE). This license does
not grant rights to Dreaming Spanish's content, branding, or service.

## [R1 release highlights](CHANGELOG.md#r1)

This fork adds muted card previews, a playback timeline with accelerated seeking, improved remote navigation and email login, and seamless refresh rate matching on supported TVs.

## Features

- Android TV launcher support with app icon and banner.
- Fullscreen WebView for the Dreaming Spanish website.
- Persistent Dreaming Spanish login through WebView cookies/storage.
- Fresh HTML and same-origin data requests, while static assets use the normal HTTP cache. Login and settings remain stored.
- Persisted website video queries are cleared before startup so the library loads fresh data instead of showing an old list first. Other stored data, including pending watch updates, is preserved.
- Desktop viewport on TV to avoid the mobile layout.
- Remote-friendly selection navigation for video cards, toolbar filters, menus, and watch-page controls.
- Optional mouse-pointer navigation mode.
- Watch-page cleanup that focuses on the video and description.
- Support for both Dreaming Spanish/Shaka videos and embedded YouTube videos.
- TV fullscreen mode for video playback.
- Website autoplay toggle.
- Auto fullscreen toggle.
- Page refresh and session reset from the in-app settings menu.

## Remote Control

In selection mode an indigo ring marks the current item. Video cards keep their size while you move. Where the site provides a preview, it starts muted after one second on the same card and stops when you move away. The pointer appears only in mouse mode.

- `DPAD left/right/up/down`: move the current selection.
- `OK` / `Enter`: activate the selected item.
- `Back`: close an open menu or player controls, exit fullscreen, or return to the start page. Leaving a video opened directly from Browse restores the previous browse filters. On the start page, Back closes the app.
- In the Android TV emulator, press `Backspace` (⌫) to dismiss menus and dialogs outside text fields.
- Long press `Back`: open the app settings menu.
- `Channel up/down`, `Page up/down`, or media seek keys: scroll the page.
- Media play/pause keys: toggle video playback when supported by the current player.

In the login dialog, press OK on Email and enter the email address associated with your Dreaming account. Back hides the keyboard first. In the emulator, Backspace deletes text and hides the keyboard when the field is empty.

On Profile, Series, Library, Progress and Premium, press Right from the sidebar or Down from the header to enter the page. Use the arrow keys to navigate its controls and scroll through long lists.

On browse pages, the app prefers selecting video cards and avoids most surrounding buttons.

### During playback

- Press `OK` to show the timeline and controls. Press `OK` again to pause or resume.
- Press `Left` or `Right` to rewind or advance 10 seconds, even when controls are hidden. Hold for repeated skips. After two seconds, each skip increases to 30 seconds.
- Press `Up` to reach the buttons, then `Left` or `Right` to choose Play/Pause, Quality or Fullscreen. Press `OK` to activate the button, or `Down` to return to the timeline.
- Press `Back` to close Quality, hide the controls, then leave fullscreen on successive presses.

Controls hide after five seconds of inactivity during playback. They stay visible while paused or choosing quality. Seeking becomes available when the player reports its position and duration.

On Android TV 12 or later, fullscreen playback can request a compatible refresh rate after measuring the video frame rate. The app only requests seamless alternatives reported by the display. It keeps the default for embedded YouTube, unsupported modes and devices, and restores the default on pause or exit.

## Settings Menu

Open the settings menu with a long press on `Back`.

Available settings:

- `Navigation`: switch between selection mode and mouse-pointer mode.
- `Website autoplay`: enable or disable Dreaming Spanish autoplay for the next video.
- The autoplay choice is saved using the website's own setting before startup and synchronized with its switch when a watch page opens.
- `Auto fullscreen`: enable or disable automatic TV fullscreen after selecting a video.
- `Refresh page`: reload the current Dreaming Spanish page.
- `Reset session`: clear WebView cookies, cache, local storage, session storage, history, and reload the start page.
- `Exit`: stop playback and close the app.

## Build Requirements

- Android Studio or a local Android SDK.
- JDK compatible with the Android Gradle Plugin.
- Android SDK platform for `compileSdk 37`.
- ADB if you want to install from the command line.

This project uses the Gradle wrapper included in the repository.

## Debug Build

From the repository root:

```sh
JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" \
ANDROID_HOME="$HOME/Library/Android/sdk" \
./gradlew assembleDebug
```

The debug APK is written to:

```text
app/build/outputs/apk/debug/app-debug.apk
```

## Install On Android TV

Connect to the device with ADB, then install the debug APK:

```sh
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

For a network-connected Android TV device:

```sh
adb connect <device-ip>:5555
adb -s <device-ip>:5555 install -r app/build/outputs/apk/debug/app-debug.apk
```

Start the app from the Android TV launcher, or from ADB:

```sh
adb shell monkey -p com.bodiug.dreamingspanish -c android.intent.category.LEANBACK_LAUNCHER 1
```

## Clean Build Output

```sh
./gradlew clean
```

Generated Gradle files, APKs, local SDK paths, and build outputs are ignored by Git.

## Release Builds

Only debug signing is configured at the moment. For a release APK or Android App Bundle, add a release signing config in `app/build.gradle`, keep signing secrets out of Git, and then run the relevant Gradle task:

```sh
./gradlew assembleRelease
```

or:

```sh
./gradlew bundleRelease
```

## Continuous Integration and Releases

Every push and pull request runs `.github/workflows/ci.yml`, which runs the
behavior regression tests, builds the debug APK, and runs Android Lint.

This fork releases from `main` using tags `R1`, `R2`, and so on. Increment
`versionCode` in `app/build.gradle`, set `versionName` to the tag, and add a
matching section to [CHANGELOG.md](CHANGELOG.md). Push the release commit to
`main` before pushing its tag. For example, for the next release after R1:

```sh
git switch main
git push origin main
git tag -a R2 -m "R2"
git push origin R2
```

The release workflow verifies the tagged commit belongs to `main`, runs the
tests and Android lint, and publishes a GitHub release with the matching
changelog notes and debug-signed APK.

## Development Notes

`MainActivity.java` is the orchestrator: Activity lifecycle, `WebView` setup, and remote key handling. The other TV behavior lives in dedicated classes:

- `TvWebScripts.java`: loads and caches the injected JS, and builds the small calls into it.
- `SettingsOverlay.java`: the in-app settings menu UI and its options.
- `DesktopHtmlInterceptor.java`: sets the desktop viewport and serves the TV startup scripts to both WebView and the site's service worker.
- `AutoFullscreenRequest.java`: scopes automatic fullscreen retries to the selected video and invalidates cancelled requests.
- `CursorView.java`: the on-screen pointer used in mouse mode.

The CSS and JavaScript injected into Dreaming Spanish pages after load — to adapt layout, navigation, playback controls, fullscreen behavior, autoplay handling, and menu focus for Android TV — lives in `app/src/main/assets/js/`:

- `ds-tv-core.js`: layout CSS, the shared player-controls overlay, and D-pad spatial navigation.
- `ds-tv-playback-state.js`: tracks playback per page and player so only a video that has played can trigger automatic fullscreen exit.
- `ds-tv-focus.js`: focus styling and initial tab order.
- `ds-tv-autoplay.js`: the website autoplay toggle.
- `ds-tv-network.js`: keeps website data fresh while allowing static asset caching.

Navigation reuses layout measurements only within a single remote-key action. Player controls update in batches when relevant elements change. Autoplay reuses the active switch, and automatic fullscreen checks player readiness instead of waiting a fixed startup delay.

Run all behavior regression tests with `node --test tools/*.test.mjs` using Node.js 22 and a JDK on `PATH` or configured through `JAVA_HOME`. The suite covers playback state, player controls, and fullscreen request cancellation. Run Android Lint with `./gradlew lintDebug`.

To check startup on a TV, let the signed-in video grid load, then force-stop and reopen the app without clearing its data. The site's service worker can take over script requests on subsequent launches. Confirm that the grid loads again and pressing Right moves focus to the next card. If the screen stays blank, check Logcat for HTML returned in place of JavaScript under `/_dreamingspanish_tv/`.
