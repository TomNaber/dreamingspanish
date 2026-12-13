#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export JAVA_HOME="${JAVA_HOME:-/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home}"
adb="$ANDROID_HOME/platform-tools/adb"
emulator="$ANDROID_HOME/emulator/emulator"
avd=Dreaming_Spanish_TV_API_34

find_tv() {
  local serial name
  while read -r serial; do
    name=$("$adb" -s "$serial" emu avd name 2>/dev/null | tr -d '\r' | head -1) || continue
    if [[ "$name" == "$avd" ]]; then
      echo "$serial"
      return
    fi
  done < <("$adb" devices | awk '/^emulator-/ && $2 == "device" {print $1}')
}

./gradlew assembleDebug
"$adb" start-server
serial=$(find_tv)
# A headless emulator accepts installs and launches but has no window to show.
headless="qemu-system-[^ ]+ .*[-]avd $avd( |$).*"
if [[ -n "$serial" ]] && pgrep -f "${headless}-no-window( |$)" >/dev/null; then
  echo "Restarting headless $avd with a window..."
  "$adb" -s "$serial" emu kill
  deadline=$((SECONDS + 30))
  while pgrep -f "${headless}-no-window( |$)" >/dev/null; do
    if (( SECONDS >= deadline )); then
      echo "Timed out waiting for the headless emulator to stop." >&2
      exit 1
    fi
    sleep 1
  done
  serial=""
fi
if [[ -z "$serial" ]]; then
  echo "Starting $avd..."
  mkdir -p build
  "$emulator" -avd "$avd" -no-snapshot-load >build/tv-emulator.log 2>&1 </dev/null &
  emulator_pid=$!
fi

deadline=$((SECONDS + 180))
until [[ -n "$serial" && $("$adb" -s "$serial" shell getprop sys.boot_completed 2>/dev/null) == 1 ]]; do
  if (( SECONDS >= deadline )); then
    echo "Timed out waiting for $avd. Check build/tv-emulator.log." >&2
    exit 1
  fi
  sleep 2
  serial=$(find_tv)
done

echo "Installing on $avd ($serial)..."
"$adb" -s "$serial" install -r app/build/outputs/apk/debug/app-debug.apk
"$adb" -s "$serial" shell am start -S -W -n com.bodiug.dreamingspanish/.MainActivity

# Keep the Run session alive while its emulator window is open.
if [[ -n "${emulator_pid:-}" ]]; then
  wait "$emulator_pid"
fi
