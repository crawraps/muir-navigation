# @uilim/navigation

A stack, tabs and modal routes for Expo Router. Reanimated moves the screens, and they follow your finger when you go back, including with Android's back gesture.

You draw the headers, the tab bar and the sheets. The library places nothing by itself: your layouts do.

Works with Expo Router 58 and React Native 0.88 and up. The API can still change in any `0.x` version; the [design](docs/design.md) describes the scope and the reasons.

## Install

```sh
npx expo install @uilim/navigation react-native-reanimated react-native-worklets react-native-gesture-handler react-native-screens
```

Turn on Android's back gesture in the app config, then build the app again. Expo Go does not include the library's native code.

```json
{ "expo": { "android": { "predictiveBackGestureEnabled": true } } }
```

## Stack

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

- Put one `BackProvider` around the outermost navigator. You can nest stacks and tabs inside it.
- Give every screen a background, for example through the router's `screenLayout`. Without one the covered screen shows through.
- Covered screens keep their state, and their effects keep running. Use the router's `useFocusEffect` for what must pause, or `keep: false` to let go of a covered screen.
- A screen held by `usePreventRemove` shows no preview; back runs its callback.

| Option of a screen | |
| --- | --- |
| `presentation` | `modal` opens the screen in a [modal](#modal-routes); `card` is the default |
| `keep` | `false` lets go of the screen's content while it is covered |
| `gesture` | `false` turns off the preview on this screen; going back still works |

| Prop of `Stack` and `Tabs` | |
| --- | --- |
| `motion` | Changes to the default motion, such as `{ preview: { scale: 0.85 } }`. Define it outside the component |
| `motionStrength` | `system` (the default) follows the device; or `full`, `reduced`, `none` |

## Tabs

`layout` draws what is around the active tab. It gets the tab as `children`, and `useTabs` has the rest.

```tsx
// app/(tabs)/_layout.tsx
import { useTabs } from '@uilim/navigation'
import { Tabs } from '@uilim/navigation/expo-router'
import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'

const labels: Record<string, string> = { index: 'Home', search: 'Search' }

function TabsLayout({ children }: { children: ReactNode }) {
  const { tabs, active, select } = useTabs()
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{children}</View>
      <View accessibilityRole='tablist' style={{ flexDirection: 'row' }}>
        {tabs.map(({ name }) => (
          <Pressable
            accessibilityRole='tab'
            accessibilityState={{ selected: name === active }}
            key={name}
            onPress={() => select(name)}
            style={{ flex: 1, padding: 16 }}
          >
            <Text>{labels[name]}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

export default function Layout() {
  return (
    <Tabs layout={TabsLayout}>
      <Tabs.Screen name='index' />
      <Tabs.Screen name='search' />
    </Tabs>
  )
}
```

- `select` opens a tab. On the active one it returns to the tab's first screen, and scrolls that up if it uses the router's `useScrollToTop`.
- `tabs` lists every route of the folder. Leave out of your bar what does not belong there.
- A tab mounts on its first visit and keeps its state. The effects of hidden tabs keep running, as those of covered screens do.
- Back in another tab goes to the first one. Change that with the router's `backBehavior`.

## Modal routes

A modal route has its own address, and opens in a frame you make: a sheet, a dialog, or one of them by the width of the window. Mark the screen, and put a `ModalOutlet` in the layout it should cover.

```tsx
// app/_layout.tsx
import { BackProvider, ModalOutlet } from '@uilim/navigation'
import { Stack } from '@uilim/navigation/expo-router'
import { Frame } from '../ui/frame'

/** Puts the tabs under a link straight to a modal. */
export const unstable_settings = { anchor: '(tabs)' }

export default function Layout() {
  return (
    <BackProvider>
      <Stack>
        <Stack.Screen name='(tabs)' />
        <Stack.Screen name='note/[id]' options={{ presentation: 'modal' }} />
      </Stack>
      <ModalOutlet frame={Frame} />
    </BackProvider>
  )
}
```

```tsx
// ui/frame.tsx
import type { ModalFrameProps } from '@uilim/navigation'
import { useEffect } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

/** The least a frame does. Yours would move. */
export function Frame({ open, dismissible, onDismiss, onClosed, children }: ModalFrameProps) {
  useEffect(() => {
    if (!open) onClosed()
  }, [open, onClosed])

  if (!open) return null
  return (
    <View style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end' }]}>
      <Pressable
        accessibilityLabel='Close'
        disabled={!dismissible}
        onPress={onDismiss}
        style={[StyleSheet.absoluteFill, { backgroundColor: '#0006' }]}
      />
      <View style={{ height: '70%', backgroundColor: '#fff' }}>{children}</View>
    </View>
  )
}
```

- **Call `onClosed` once the frame has finished closing.** Until then its screens stay mounted.
- A layout can have an outlet of its own, such as the one of the tabs. The library uses the deepest outlet on a visible screen.
- Without an outlet, or without the `anchor` on a direct link, the screen opens as a card.
- A screen you push from a modal opens in the same frame. Back returns to the one before, and `onDismiss` closes them all.
- **A navigator inside a modal needs a height.** Give the frame one, as above, or put a view with a height around the navigator. Plain screens can be as tall as their content.
- Keep an outlet at the same place in the tree when the window changes size. If it goes away, an open modal moves to another outlet and loses its state, including the step a navigator inside it was on.
- A modal of a stack inside a tab closes while another tab or screen covers that stack, and opens again without its state when you return.
- `dismissible` is `false` while a screen in the frame uses `usePreventRemove`.

### Frames that take back themselves

Without more work, back closes the modal at the end of the gesture. A UI library that tracks its open sheets can take back first, and preview the gesture. Pass that as a target, in an array you define outside the component:

```tsx
import { type BackTarget, BackProvider } from '@uilim/navigation'
import type { ReactNode } from 'react'

declare const openSheets: BackTarget
const targets = [openSheets]

function Root({ children }: { children: ReactNode }) {
  return <BackProvider targets={targets}>{children}</BackProvider>
}
```

A target says how many things it has open, closes the top one, and may follow the gesture. When back reaches your frame that way, call its `onBack`, and preview only while `backCloses` is `true`: otherwise back goes a step back inside the modal. The [example](example/src/ui/sheet.tsx) has a sheet that does this by hand.

## Ask before leaving the app

```tsx
import { useExitGuard } from '@uilim/navigation'
import { Alert } from 'react-native'

/** Render it inside BackProvider, next to the navigator. */
export function ExitGuard() {
  useExitGuard(leave => {
    Alert.alert('Leave the app?', undefined, [{ text: 'Stay' }, { text: 'Leave', onPress: leave }])
  })
  return null
}
```

Android calls it when back has nothing left to go back to. iOS has no such back, so there it does nothing.

## What to expect

| | Android | iOS |
| --- | --- | --- |
| Preview | Android 14 up, from both edges | Every supported version, from the leading edge |
| Older versions | Go back without one | |

React Native keeps its own back handler on at all times, so Android does not preview the home screen when back leaves the app.

## See it

CI builds an Android app that shows every feature. Open the newest green run of the [Android workflow](https://github.com/crawraps/uilim-navigation/actions/workflows/android.yaml), signed in to GitHub, and download `showcase-android`.

## For coding agents

The package ships a guide for agents that build an app with it: `node_modules/@uilim/navigation/skills/navigation/SKILL.md`. Point your `AGENTS.md` or a skill of your own at that file.

## License

MIT
