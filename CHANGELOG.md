# Changelog

## R2

R2 fixes a blank screen on startup and makes Browse quicker to navigate with a TV remote.

- **Scroll smoothly in both directions.** Browse keeps loaded rows in place when you pause, so you can scroll back up without waiting for the grid to rebuild. A long scroll can still pause while the website loads more rows.
- **Reopen the app reliably.** Startup scripts now load even when the website's service worker handles requests.
- **Keep your Browse settings.** The TV remembers your last sort and filters across launches. Search text and video links stay out of the saved settings. Reset session restores the defaults.
- **Move one row per press.** Up and Down keep the selection in the same column. Cards stay the same size and titles keep their line breaks as rows load.
- **Keep one focus ring on the card.** Opening a video no longer briefly outlines its title inside the selected card.
- **Cancel the next video with the remote.** When the autoplay countdown appears, the app highlights Cancel, including in fullscreen. Press **OK** or **Back** to stop the countdown. Autoplay stays enabled for later videos.
- **See thumbnails sooner.** On repeat launches, the app checks the first two rows against the previous list and starts loading matching thumbnails while the grid takes shape. The app adds no video prefetching or video cache.
- **Return to Browse faster.** Back can reuse the loaded Browse page after a video or a visit to Series, Library or Progress.

Install `Dreaming-Spanish-TV-R2.apk` over R1, an earlier R2 build or R3 to keep your login and settings. This updated R2 uses Android version code 12 and the same debug signing certificate as the previous builds.

## R1

Our first Android TV release builds on [Dreaming Spanish v1.0.6](https://github.com/bodiug/dreamingspanish/tree/d16ddf6ad475e66b447ff66e1dbe0a857d57f0d5). It adds the following improvements for TV remotes.

- **Browse with previews.** An indigo ring shows the selected card. Stay on a card for one second to start a muted preview where available. Move away to stop it.
- **Seek from the remote.** Press Left or Right to skip 10 seconds, even with controls hidden. Hold for two seconds to switch to 30-second skips. Press OK to show the timeline and again to pause or resume.
- **Navigate menus and sign in.** Use the D-pad to reach email login and move through dialogs, filters, and pages such as Series and Library. Back dismisses the keyboard or open menu first.
- **Match the display to the video.** On Android TV 12 or later, fullscreen playback can request a compatible refresh rate when the display supports seamless switching. Pausing or exiting restores the default. Embedded YouTube playback keeps the default rate.
- **Start up with the site's security policy intact.** The app loads its startup scripts as separate files so it can leave the website's restrictions on inline scripts in place.

The APK is debug-signed. Direct hosted playback and WebView version detection come from upstream v1.0.6 and earlier.

## v1.0.6

### Improved

- Report the Chrome version of the installed Android System WebView instead of a fixed, outdated Chrome 120 user agent.

## v1.0.5

### Fixed

- Start videos directly in the website's own player when available, instead of a YouTube embed that could stall for up to 20 seconds or fail during playback and restart the video from the beginning.

## v1.0.4

### Fixed

- Fix a blank white screen on startup after the website started enforcing a Content Security Policy that blocked the app's injected scripts.

## v1.0.3

### Fixed

- Restore remote navigation from the sidebar to video cards after the website moved playback links into nested card titles.
- Select the complete video card and activate its playback link instead of nearby options buttons, while retaining support for the previous card layout.

## v1.0.2

### Added

- Add an Exit command to stop playback and close the app from settings.
- Add regression tests and Android Lint checks to continuous integration.

### Fixed

- Apply website autoplay settings in clean sessions and when opening another video.
- Honor the automatic fullscreen setting and cancel outdated fullscreen requests.
- Prevent previous player events from prematurely closing fullscreen.
- Support player controls in both mouse and selection navigation modes.
- Hide selected player controls after inactivity and limit Shaka quality-selection retries.
- Return to the start page instead of browser history when pressing Back outside fullscreen.
- Restore website focus after closing settings and support modern Android Back handling.
- Load fresh video data instead of initially showing a persisted, outdated video list.

### Improved

- Cache static website assets while keeping HTML and website data fresh.
- Reuse layout measurements within each remote-key action.
- Batch relevant player updates and avoid repeated autoplay scans and storage writes.
- Start automatic fullscreen when the player is ready instead of using a fixed startup delay.
- Simplify settings by using Back to close the menu and remove duplicate fullscreen code.

## v1.0.1

- Prepare v1.0.1 and fix Android SDK setup (b3fc82b)
- Add MIT license and clarify unofficial project status (c9e2d47)
- Fix frozen time display when revealing player controls remotely (6828af5)
- Exit TV fullscreen automatically when the video ends (890f1c7)
- Update changelog for v1.0.0 (042dbdf)

## v1.0.0

- Stop hardcoding a machine-specific org.gradle.java.home (2952189)
- Fix CI: correct Android platform package id to android-37.0 (97fac12)
- Fix CI: use android-actions/setup-android to expose sdkmanager (7bb0fb6)
- Add CI build check and tag-triggered release pipeline (0ac8efe)
- Update README development notes for the class/asset split (5c3e2b6)
- Fix player controls staying visible after player node swap (57d1713)
- Enable WebView remote debugging in debug builds (4455a52)
- Extract inline JS to asset files and split MainActivity (7dab54e)
- Handle fullscreen back before exit (16fb579)
- Unify TV player controls (22e67d7)
- Document app usage and builds (69de274)
- Initial Android TV WebView app (8128d1e)
