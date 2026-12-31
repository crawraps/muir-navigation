# @uilim/navigation: design

A stack and tabs for Expo Router whose transitions run on Reanimated and follow the finger when going back, including Android's back gesture.

Expo Router's own `Stack` shows no preview during Android's back gesture, and its experimental stack that does has no modals or sheets (SDK 58). This library fills that gap. Its motion starts from little-fire's `packages/frontend/navigation`.

## Scope

In: drawing screens, transitions, back gestures on both platforms, the order in which things receive back.

Out: routes, links and history, which belong to the router; headers and tab bars, which the app draws; sheets and dialogs, which the app passes in. It does not depend on `@uilim/native-ui`.

## Entry points

| Import | Holds | Extra peers |
| --- | --- | --- |
| `@uilim/navigation` | Motion values and types, `BackProvider`, `ModalOutlet`, `useTabs`, `useExitGuard` | None |
| `@uilim/navigation/expo-router` | `Stack`, `Tabs` | `expo-router` 58 up |

Required peers: `react`, `react-native`, `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `react-native-screens`.

The screens are written against the small `standard-navigation` contract that Expo Router's custom navigators use, so a React Navigation entry point can follow. It is not promised until someone needs it and it has been tried.

## API

```tsx
// app/_layout.tsx
<BackProvider targets={[modalStack]}>
  <Stack>
    <Stack.Screen name='(tabs)' />
    <Stack.Screen name='sign-in' options={{ presentation: 'modal' }} />
  </Stack>
  <ModalOutlet frame={SheetOrDialog} />
</BackProvider>

// app/(tabs)/_layout.tsx
<Tabs layout={TabsLayout} />

function TabsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <TabBar />
      <ModalOutlet frame={SheetOrDialog} />
    </>
  )
}
```

**Layouts decide where things are drawn.** The library has no idea of a bar, and does not place modals: a layout does, by what it renders around `children` and where it puts a `ModalOutlet`.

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
}

type TabsProps = Pick<StackProps, 'motion' | 'motionStrength'> & {
  /** Draws what is around the active tab, such as a bar. It is given only the tab. */
  layout: ComponentType<{ children: ReactNode }>
}

/** The tabs around this component: for their layout, or anything inside it. */
function useTabs(): { tabs: readonly { name: string }[]; active: string; select(name: string): void }

/** Where modal screens are drawn. */
function ModalOutlet(props: { frame: ComponentType<ModalFrameProps> }): ReactNode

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

`BackTarget` has the same shape as `modalStack` in `@uilim/native-ui`, so the two fit without knowing each other.

## Behaviour

- Back goes to the first target with something open, then the navigators, then the exit guard, then out of the app. Of the navigators, one in a modal goes before those under it, and a deeper one before those around it.
- A push finishes any running animation at once. A popped screen stays drawn until its animation ends.
- A screen held by the router's `usePreventRemove` shows no preview, and back runs its callback.
- Covered screens stay mounted and keep their state. **Their effects keep running**; use the router's `useFocusEffect` for what must pause.
- All motion is one value from 0 to 1 per transition, moved by a timing or by the finger. Letting go adds a second one, from where the finger was to the end.
- Screens draw their own background, for example through the router's `screenLayout`. The stack has no colours.
- Back stays with the library while screens change, so a gesture is never cut off by a render.

## Tabs

- A tab mounts on its first visit, and keeps its state from then on. As with covered screens, its effects keep running.
- `select` on the active tab returns its stack to the first screen, unless a guard holds one. On the first screen it tells the router's `useScrollToTop` instead.
- Back in another tab goes to the first tab, by Expo Router's `backBehavior`.
- `useTabs` lists every route, and has no options for a bar. Which routes a bar shows, with what text and icon, is a list in the app.

## Modal routes

- **What opens in a modal:** the first screen of a stack with `presentation: 'modal'`, and every screen after it in that stack. A stack's first screen is never one, since nothing would be under it. So a link straight to a modal needs `unstable_settings.anchor`, or it opens as a card.
- **Where:** in the deepest `ModalOutlet` on a visible screen. It stays there until it has closed. If that outlet goes away, the modal moves to the next best one, or becomes a card, and its screens mount anew. A navigator inside it starts over at its first screen, since Expo Router forgets one that is gone for a moment.
- A stack inside a tab or another screen has its modals open only while it is on screen itself. They close when another tab or screen covers it, and open again, mounted anew, when it returns.
- One frame per stack: a second modal takes the place of the first in it, with a short fade. The covered one keeps its state.
- A frame stays mounted while it closes, with what it last showed, until it calls `onClosed`.
- **Layers.** The page is layer 0. What is in a modal is one layer above the stack it belongs to and above every modal open before it. Back looks at the highest layer first, and the frame's `onBack` goes back in that layer: a step inside the modal, then the modal itself.
- A guard in any of a frame's screens makes it not `dismissible`.
- Screens in a frame are as tall as their content, and fill a frame that has a height. A navigator has no height by itself, so one inside a modal needs such a frame, or a view with a height around it.

A modal drawn elsewhere is outside the part of the tree where its stack told it about the router. There it would take itself for a part of the active tab: `useIsFocused` would be `false`, and `usePreventRemove` would guard the tabs. So the stack reads the router's contexts and wraps the modal in them. Five of the six are private to Expo Router; `src/expo-router/lib/router-contexts.ts` is the only file that imports them, and a test names any that moved.

## Leaving the app

`useExitGuard` is asked when nothing else takes back. Its `leave` does what React Native does on the first screen, with the library's own callback off for that moment. `BackHandler.exitApp()` would run the callback again and ask again. Android may only move the app to the background, so the callback is turned on again right after.

## The back gesture

| | Android | iOS |
| --- | --- | --- |
| Source | A Turbo Module around `OnBackPressedCallback` | A pan from the leading edge, read by Gesture Handler |
| Preview | Android 14 up, from both edges; older versions go back without one | Every supported version |
| Needs | `predictiveBackGestureEnabled` in the Expo config, or `enableOnBackInvokedCallback` in the manifest | Nothing |

React Native's activity keeps its own back callback on at all times (confirmed in 0.88.2). That stops Android's preview of the home screen when back would leave the app. Turning it off means reaching a private field, so a public library offers it only as an opt-in, `BackProvider homePreview`, and only if the probe in Little Fire Native shows it works. The better fix is a change in React Native itself.

## Decisions

- **Built on `createStandardRouterNavigator`**, stable since Expo SDK 58. The one use of Expo Router's internals is the contexts for modal routes above.
- **iOS does not get Apple's transition.** The point of the library is one motion that the app controls. Apps that want the system's look should use Expo Router's `Stack`.
- **No header.** Screens draw their own.

## Risks

- `standard-navigation` is at 0.0.x, where any release may break. Expo Router 58 asks for `^0.0.5`, which matches only 0.0.5. Take its types through `expo-router`, and do not depend on it directly.
- Each Expo SDK can change the navigator contract. The private contexts can move in any of them. A release is tied to the one SDK it was tried with, which the range of the `expo-router` peer says.
