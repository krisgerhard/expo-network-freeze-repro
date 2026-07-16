# expo-network freeze repro

Minimal reproduction for: **`isInternetReachable` stays `false` forever after the app is frozen in the background** — a stale, out-of-order `onLost` event is emitted after the reconnect events, with no correction ever following.

The screen shows two streams side by side:

- `EVT` — `onNetworkStateChanged` events (exactly what `useNetworkState` consumes)
- `POLL` — `getNetworkStateAsync()` queried every 3 s (ground truth; always correct)

**The bug is reproduced when the newest `EVT` row says `reachable=false` (red) while newer `POLL` rows say `reachable=true`.** From that point no corrective `EVT` ever arrives — any `useNetworkState` consumer is stuck offline permanently.

## Setup

```sh
npm install
npx expo run:android   # physical device recommended (bug involves the cached-apps freezer)
```

## Steps

With the app foregrounded and Wi-Fi connected:

```sh
adb shell svc wifi disable
```

1. Observe a correct `EVT NONE connected=false reachable=false`.
2. Press Home. **Wait ~45 s** so Android's cached-apps freezer freezes the process (the `POLL` entries stop — that's the marker).
3. `adb shell svc wifi enable` **while the app is frozen**.
4. Wait ~20 s, then foreground the app.

## Expected

The event stream converges to the actual state — a final `EVT` with `reachable=true` (at the latest on returning to the foreground).

## Actual

Deferred callbacks are delivered out of order: `EVT WIFI true/true` (reconnect), then a stale `EVT NONE false/false` — and then nothing, ever. `POLL` rows keep reporting `reachable=true`, the "Query now" button returns `reachable=true`, but the last event remains `false`.

Reproduced 2 of 3 runs on a physical OnePlus NE2213 (Android 16 / API 36, ColorOS). The Wi-Fi restore must land while the process is actually frozen — if the app has only been backgrounded a few seconds, events still arrive correctly.

![Stuck false after freeze — newest EVT reports reachable=false while every newer POLL reports reachable=true](evidence/stuck-false-after-freeze.png)

## Notes

- Timing matters: freezer kick-in is device/OEM dependent (~10–30 s after backgrounding on the test device).
- No third-party dependencies; the app is `create-expo-app --template blank` + `expo-network`.
