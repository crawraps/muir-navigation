# @uilim/navigation

A stack for Expo Router with Reanimated transitions that follow your finger when going back, including Android's back gesture.

**Early days.** The stack works; tabs, modal routes and an exit guard are next. The [design](docs/design.md) describes the scope and the public API, which can still change in any `0.x` version.

Works with Expo Router 58 and React Native 0.88 and up.

## Install

```sh
npx expo install @uilim/navigation react-native-reanimated react-native-worklets react-native-gesture-handler react-native-screens
```

Turn on Android's back gesture in the app config, then build the app again. It does not work in Expo Go.

```json
{ "expo": { "android": { "predictiveBackGestureEnabled": true } } }
```

## Use

```tsx
// app/_layout.tsx
import { BackProvider } from '@uilim/navigation'
import { Stack } from '@uilim/navigation/expo-router'

export default function Layout() {
  return (
    <BackProvider>
      <Stack />
    </BackProvider>
  )
}
```

- Put one `BackProvider` around the outermost navigator. Stacks can be nested inside it.
- Screens draw their own background and header. Give every screen a background through the router's `screenLayout`, or the covered one shows through.
- Covered screens stay mounted and keep their state, and their effects keep running. Use the router's `useFocusEffect` for what must pause, or `options={{ keep: false }}` to let go of a covered screen.
- A screen held by `usePreventRemove` shows no preview; back runs its callback.

### Options

| Option | |
| --- | --- |
| `keep` | `false` lets go of the screen's content while it is covered |
| `gesture` | `false` turns off the preview on this screen; going back still works |

| Prop of `Stack` | |
| --- | --- |
| `motion` | Changes to the default motion, such as `{ preview: { scale: 0.85 } }` |
| `motionStrength` | `system` (the default) follows the device; or `full`, `reduced`, `none` |

### Sheets and dialogs

Pass whatever should take back before the screens do as `targets`. Each one says how many things it has open, closes the top one, and may follow the gesture. See `BackTarget`.

## What to expect

| | Android | iOS |
| --- | --- | --- |
| Preview | Android 14 up, from both edges | Every supported version, from the leading edge |
| Older versions | Go back without one | |

React Native keeps its own back handler on at all times, so Android does not preview the home screen when back leaves the app.

## License

MIT
