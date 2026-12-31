# @uilim/navigation: design

A stack and tabs for Expo Router whose transitions run on Reanimated and follow the finger when going back, including Android's back gesture.

Expo Router's own `Stack` shows no preview during Android's back gesture, and its experimental stack that does has no modals or sheets (SDK 58). This library fills that gap. Its motion starts from little-fire's `packages/frontend/navigation`.

## Scope

In: drawing screens, transitions, back gestures on both platforms, the order in which things receive back.

Out: routes, links and history, which belong to the router; headers and tab bars, which the app draws; sheets and dialogs, which the app passes in. It does not depend on `@uilim/ui`.

## Entry points

| Import | Holds | Extra peers |
| --- | --- | --- |
| `@uilim/navigation` | Motion values and types, `BackProvider`, `useExitGuard` | None |
| `@uilim/navigation/expo-router` | `Stack`, `Tabs` | `expo-router` 58 up |

Required peers: `react`, `react-native`, `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `react-native-screens`.

The screens are written against the small `standard-navigation` contract that Expo Router's custom navigators use, so a React Navigation entry point can follow. It is not promised until someone needs it and it has been tried.

## API

```tsx
// app/_layout.tsx
<BackProvider targets={[modalStack]}>
  <Stack modalFrame={SheetOrDialog}>
    <Stack.Screen name='(tabs)' />
    <Stack.Screen name='sign-in' options={{ presentation: 'modal' }} />
  </Stack>
</BackProvider>
```

```ts
type StackOptions = {
  presentation?: 'card' | 'modal'
  /** `false` lets go of the screen while it is covered. Defaults to `true`. */
  keep?: boolean
  /** `false` turns off the back gesture for this screen; the back button still works. */
  gesture?: boolean
}

type StackProps = {
  /** Changes to the default motion; a timing is replaced whole. */
  motion?: MotionOverrides
  /** `system` follows the device: a crossfade without a preview when motion is reduced. */
  motionStrength?: 'system' | 'full' | 'reduced' | 'none'
  /** Draws modal routes. Without it they open as cards. */
  modalFrame?: ComponentType<ModalFrameProps>
}

type TabsProps = Pick<StackProps, 'motion' | 'motionStrength'> & {
  /** Draws the tab bar. */
  bar?: ComponentType<{ tabs: readonly TabItem[]; active: string; select(name: string): void }>
}

/** Something that takes back before the navigator does, such as open sheets. */
type BackTarget = {
  readonly size: number
  subscribe(listener: () => void): () => void
  closeTop(): void
  previewTop(): BackPreview | null
}
type BackPreview = { progress(progress: number): void; commit(): void; cancel(): void }

type ModalFrameProps = {
  open: boolean
  dismissible: boolean
  /** Back closes the frame, so it may preview that; otherwise back changes its content. */
  backCloses: boolean
  onBack(): void
  onDismiss(): void
  onClosed(): void
  children?: ReactNode
}

/** While mounted, back with nothing left to go back to calls `onExit` instead of leaving. Android only. */
function useExitGuard(onExit: (leave: () => void) => void): void
```

`BackTarget` has the same shape as `modalStack` in `@uilim/ui`, so the two fit without knowing each other.

## Behaviour

- Back goes to the first target with something open, then the router, then the exit guard, then out of the app.
- A push finishes any running animation at once. A popped screen stays drawn until its animation ends.
- A screen held by the router's `usePreventRemove` shows no preview, and back runs its callback.
- Covered screens stay mounted and keep their state. **Their effects keep running**; use the router's `useFocusEffect` for what must pause.
- All motion is one value from 0 to 1 per transition, moved by a timing or by the finger. Letting go adds a second one, from where the finger was to the end.
- Screens draw their own background, for example through the router's `screenLayout`. The stack has no colours.
- Back stays with the library while screens change, so a gesture is never cut off by a render.

## The back gesture

| | Android | iOS |
| --- | --- | --- |
| Source | A Turbo Module around `OnBackPressedCallback` | A pan from the leading edge, read by Gesture Handler |
| Preview | Android 14 up, from both edges; older versions go back without one | Every supported version |
| Needs | `predictiveBackGestureEnabled` in the Expo config, or `enableOnBackInvokedCallback` in the manifest | Nothing |

React Native's activity keeps its own back callback on at all times (confirmed in 0.88.2). That stops Android's preview of the home screen when back would leave the app. Turning it off means reaching a private field, so a public library offers it only as an opt-in, `BackProvider homePreview`, and only if the probe in Little Fire Native shows it works. The better fix is a change in React Native itself.

## Decisions

- **Built on `createStandardRouterNavigator`**, stable since Expo SDK 58, not on Expo Router's internals.
- **iOS does not get Apple's transition.** The point of the library is one motion that the app controls. Apps that want the system's look should use Expo Router's `Stack`.
- **No header.** Screens draw their own.

## Risks

- `standard-navigation` is at 0.0.x, where any release may break. Expo Router 58 asks for `^0.0.5`, which matches only 0.0.5. Take its types through `expo-router`, and do not depend on it directly.
- Each Expo SDK can change the navigator contract. A release is tied to the SDKs it was tried with.

## Order

1. Repository setup, the Android module, `Stack` with cards, `BackProvider`. This is the navigation probe of Little Fire Native.
2. `Tabs`, modal routes, `useExitGuard`.
