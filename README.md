# Dreaming Spanish TV

This is an unofficial, independent community project. It is not affiliated with,
endorsed by, or sponsored by Dreaming Spanish or Dreaming. All third-party names
and trademarks belong to their respective owners. Using this app requires your
own access to the Dreaming Spanish service.

Dreaming Spanish TV is a small Android TV app that opens the Dreaming Spanish web app in a fullscreen native `WebView`.

The first launch opens Browse with Easy sorting and watched videos hidden.

```text
https://app.dreaming.com/spanish/browse?sort=easy&hide-watched=true
```

Subsequent launches restore your last Browse sort and filters on this TV. Search text and video links are excluded. Reset session restores the initial Browse defaults.

The app is built for TV remote navigation. It forces a desktop-style viewport, keeps the left menu visible, makes video cards easier to select, hides distracting watch-page sections, and adds TV-friendly controls for fullscreen playback, pause/play, quality selection, refresh, autoplay settings, and session reset.

This app was built with AI assistance.

The source code is available under the [MIT License](LICENSE). This license does
not grant rights to Dreaming Spanish's content, branding, or service.

## [R2 release highlights](CHANGELOG.md#r2)

Browse remembers your sort and filters and loads familiar thumbnails sooner. Each press of **Up** or **Down** moves one row, keeping card sizes and title wrapping stable. Opening a video keeps a single focus ring around its card. Press **OK** or **Back** during the autoplay countdown to cancel the next video.

## Features

- Android TV launcher support with app icon and banner.
- Fullscreen WebView for the Dreaming Spanish website.
- Persistent Dreaming Spanish login through WebView cookies/storage.
- Fresh HTML and account data. Static assets and the public Spanish catalog use WebView’s HTTP cache under the server’s freshness rules. The TV app adds no video cache or video prefetching.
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
- In the Duration and Difficulty filters, use Up and Down to choose a range handle and Left and Right to adjust it.
- `OK` / `Enter`: activate the selected item.
- `Back` closes an open menu or player controls, exits fullscreen, or returns to Browse with your saved sort and filters. On the saved Browse page, Back closes the app.
- In the Android TV emulator, press `Backspace` (⌫) to dismiss menus and dialogs outside text fields.
- Long press `Back`: open the app settings menu.
- `Channel up/down`, `Page up/down`, or media seek keys: scroll the page.
- Media play/pause keys: toggle video playback when supported by the current player.

In the login dialog, press OK on Email and enter the email address associated with your Dreaming account. Back hides the keyboard first. In the emulator, Backspace deletes text and hides the keyboard when the field is empty.

On Profile, Series, Library, Progress and Premium, press Right from the sidebar or Down from the header to enter the page. Use the arrow keys to navigate its controls and scroll through long lists.

On the Browse grid, each press of Up or Down moves one row in the same column. Release and press again for another row. Holding a direction still works for seeking during playback.

### During playback

- Press `OK` to show the timeline and controls. Press `OK` again to pause or resume.
- Press `Left` or `Right` to rewind or advance 10 seconds, even when controls are hidden. Hold for repeated skips. After two seconds, each skip increases to 30 seconds.
- Press `Up` to reach the buttons, then `Left` or `Right` to choose Play/Pause, Quality or Fullscreen. Press `OK` to activate the button, or `Down` to return to the timeline.
- Press `Back` to close Quality, hide the controls, then leave fullscreen on successive presses.
- When the next-video countdown appears, Cancel is selected automatically. Press `OK` or `Back` to stop this countdown. Autoplay stays enabled for later videos.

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
`main` before pushing its tag. For a new release, use the version from Gradle.

```sh
git switch main
git push origin main
tag=$(awk -F'"' '/versionName/ {print $2; exit}' app/build.gradle)
git tag -a "$tag" -m "$tag"
git push origin "refs/tags/$tag"
```

The release workflow verifies the tagged commit belongs to `main`, runs the
tests and Android lint, and creates a draft GitHub release for new tags with
the matching changelog notes. GitHub runners generate temporary debug keys, so their APKs
cannot update existing installations. Build the tagged commit locally with
the original debug keystore using `./gradlew assembleDebug`. Verify that
`apksigner verify --print-certs` reports the same certificate SHA-256 digest
as the previous published APK. Attach the APK as `Dreaming-Spanish-TV-${tag}.apk`
and publish the draft. When replacing an existing release, increase `versionCode`
above every published build and update the APK and notes on its existing page.

## Development Notes

`MainActivity.java` is the orchestrator: Activity lifecycle, `WebView` setup, and remote key handling. The other TV behavior lives in dedicated classes:

- `TvWebScripts.java`: loads and caches the injected JS, and builds the small calls into it.
- `SettingsOverlay.java`: the in-app settings menu UI and its options.
- `DesktopHtmlInterceptor.java`: sets the desktop viewport and serves the TV startup scripts to both WebView and the site's service worker.
- `BrowsePage.java` keeps supported sort and filter fields from the Browse URL for the next launch.
- `AutoFullscreenRequest.java`: scopes automatic fullscreen retries to the selected video and invalidates cancelled requests.
- `CursorView.java`: the on-screen pointer used in mouse mode.

The CSS and JavaScript injected into Dreaming Spanish pages after load — to adapt layout, navigation, playback controls, fullscreen behavior, autoplay handling, and menu focus for Android TV — lives in `app/src/main/assets/js/`:

- `ds-tv-core.js`: layout CSS, the shared player-controls overlay, and D-pad spatial navigation.
- On the four-column Browse grid, `ds-tv-core.js` keeps the first ten rows ready and lets WebView defer layout inside distant cards. Both visible and deferred cards reserve 275 px for the thumbnail, four title lines and badges. The row gap accounts for the difference from the site's 240 px placeholder so replacing offscreen rows keeps the selected card in place.
- `ds-tv-scroll.js` moves the Browse header and nearby rows together. Each visible row shares one animation across its cards. Repeated presses continue from the current visual position, and WebView’s reduced-motion preference disables the glide. After a pause, the app releases animation layers and keeps the loaded rows in place for a quick reversal. It updates the document scroll position near the edge of the loaded rows, before a click or page scroll, or when leaving the page.
- `ds-tv-playback-state.js`: tracks playback per page and player so only a video that has played can trigger automatic fullscreen exit.
- `ds-tv-focus.js`: focus styling and initial tab order.
- `ds-tv-autoplay.js`: the website autoplay toggle.
- `ds-tv-network.js`: keeps website data fresh while allowing static asset caching.
- `ds-tv-thumbnails.js` saves the first eight public JPEG filenames in local storage on Browse. On a repeat launch, it asks WebView to preload those images while the grid renders if the available watch links match the saved order. Locked cards can lack a link. The website always supplies the images displayed on the cards. Reset session clears the saved names.

Startup lets WebView fetch the site module while the TV script checks stored queries. Browse also opens a connection to the thumbnail server early so WebView can revalidate cached images sooner. Back from Series, Library or Progress reuses the loaded site when the previous history entry matches the saved Browse page.

Navigation reuses layout measurements only within a single remote-key action. Player controls update in batches when relevant elements change. Autoplay reuses the active switch, and automatic fullscreen checks player readiness instead of waiting a fixed startup delay.

Run all behavior regression tests with `node --test tools/*.test.mjs` using Node.js 22 and a JDK on `PATH` or configured through `JAVA_HOME`. The suite covers playback state, player controls, and fullscreen request cancellation. Run Android Lint with `./gradlew lintDebug`.

To check startup on a TV, let the signed-in video grid load, then force-stop and reopen the app without clearing its data. The site's service worker can take over script requests on subsequent launches. Confirm that the grid loads again and pressing Right moves focus to the next card. If the screen stays blank, check Logcat for HTML returned in place of JavaScript under `/_dreamingspanish_tv/`.

For a remote-control regression check, change the sort and country, force-stop the app, and verify both choices after relaunch. Move down eight rows and back up eight rows on a long list. The original card should be selected. Continue down at least 25 rows, pause, and confirm the focus ring stays on the same card as more rows load. Open a playable video, pause it, open Quality and press Back. Right should now select Fullscreen without seeking. Restore the original filters after testing.
