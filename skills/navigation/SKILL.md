---
name: navigation
description: '@uilim/navigation in an Expo Router app: its Stack, Tabs, modal routes and back. Use when adding a screen, tab, tab bar or modal route, writing a layout or modal frame, or wiring back to sheets or leaving the app.'
---

# Navigating with @uilim/navigation

This file ships with the installed version. For exact props read the doc comments in the package's `src/stack/model/types.ts`, `src/tabs/model/types.ts`, `src/modal/model/types.ts` and `src/back/model/types.ts`. `Stack` and `Tabs` come from `@uilim/navigation/expo-router`, everything else from `@uilim/navigation`.

Routes, links, params, focus and guards are Expo Router's: use `router`, `Link`, `useLocalSearchParams`, `useFocusEffect` and `usePreventRemove` as always, imported from `expo-router`. This library draws the screens and takes back.

## Setup

- One `BackProvider`, around the outermost navigator. Without it, back has no preview, modal routes open as cards, and `useExitGuard` throws.
- `"predictiveBackGestureEnabled": true` under `android` in the app config.
- A development build. Expo Go has no native part of it.

## Layouts decide

The library draws no header, no bar and no sheet, and has no prop for where one goes. Change what a layout renders:

| To | Do |
| --- | --- |
| Draw or hide a tab bar, or move it to the side | Change the component given to `Tabs` as `layout` |
| Let a modal cover the bar, or only the tab | Put `ModalOutlet` outside or inside the view around `children` |
| Give every screen a background or padding | `screenLayout` on the navigator |
| Pick what the bar shows, with texts and icons | A list in the app, keyed by route name. `useTabs().tabs` holds every route |

`layout` gets only `children`. Read `useTabs()` in it, or in anything it renders. Declare each tab with `Tabs.Screen` to fix the order. Keep the `layout` and `frame` components at module level, or every render mounts them anew.

## Screens

- **Paint a background on every screen.** A transparent one shows the screen under it.
- Covered screens and hidden tabs stay mounted, with their effects running. Put timers, subscriptions and playback in `useFocusEffect`.
- `keep: false` unmounts a covered screen's content and loses its state. It does not apply to tabs.
- Keep a `motion` object at module level.

## Modal routes

Use one for a task with its own address. For a question or a menu inside a screen, use a sheet of the UI library without a route.

1. In the stack's `_layout`: `<Stack.Screen name='note/[id]' options={{ presentation: 'modal' }} />`.
2. In the same file: `export const unstable_settings = { anchor: '(tabs)' }`, with the name of the screen that belongs under it. Without it a direct link opens as a card.
3. A `<ModalOutlet frame={Frame} />` in the layout that the modal covers. The deepest outlet on a visible screen is used, so one at the root serves the screens outside the tabs.

Open it with `router.push`, close it with `router.back()`. Screens pushed from a modal within the same stack open in the same frame. For steps, make the modal route a folder with its own `Stack`.

- **A navigator inside a modal has no height of its own.** Give the frame a height, or wrap the navigator in its `_layout` in a `View` with one. An empty sheet is the sign of this.
- Guard with `usePreventRemove` in the screen. Back then runs its callback, and `dismissible` turns `false`.
- When the outlet's layout is rebuilt, the modal moves to another outlet and its screens mount anew: state is lost, and steps start over. Keep the outlet at the same place in the tree across window sizes.
- Put a modal that must survive a change of tab in the root stack. One in a tab's own stack closes with the tab, and mounts anew when the tab returns.

### The frame

| Prop | A frame |
| --- | --- |
| `open` | Animates to it. It stays mounted while it closes |
| `onClosed` | **Calls it when the closing animation has ended.** If it does not, the closed screens stay mounted |
| `dismissible`, `onDismiss` | Calls `onDismiss` for a press outside or a drag, only while `dismissible` |
| `onBack` | Calls it if back reaches the frame through a target |
| `backCloses` | Previews the back gesture only while it is `true` |

### With @uilim/native-ui

```tsx
import { BackProvider, ModalOutlet, type ModalFrameProps } from '@uilim/navigation'
import { Stack } from '@uilim/navigation/expo-router'
import { DynamicModal, modalStack, OverlayHost } from '@uilim/native-ui'

const targets = [modalStack]

/** A sheet on phones, a dialog on wider windows. */
function Frame({ open, dismissible, backCloses, onBack, onDismiss, onClosed, children }: ModalFrameProps) {
  return (
    <DynamicModal
      allowDismissing={dismissible}
      backPreview={backCloses}
      onBack={onBack}
      onOpenChange={next => {
        if (!next) onDismiss()
      }}
      onOpenChangeComplete={next => {
        if (!next) onClosed()
      }}
      open={open}
      snapPoints={[100]}
    >
      {children}
    </DynamicModal>
  )
}

export default function Layout() {
  return (
    <OverlayHost back='external' closeLabel='Close'>
      <BackProvider targets={targets}>
        <Stack>
          <Stack.Screen name='(tabs)' />
          <Stack.Screen name='note/[id]' options={{ presentation: 'modal' }} />
        </Stack>
        <ModalOutlet frame={Frame} />
      </BackProvider>
    </OverlayHost>
  )
}
```

`back='external'` and `targets={[modalStack]}` go together. With only the first, back ignores open sheets. With only the second, both libraries answer it. `ThemeProvider` goes around all of this, as in the guide of that package.

A sheet scrolls its content, so a modal's screen has no vertical list or `ScrollView` of its own there. `DynamicModal` mounts its children anew when the window crosses 600 dp: keep form values above it.

## Back

It goes to the first target with something open, then the highest modal, then the deepest navigator on screen, then the exit guard, then out of the app. To close something of your own with back, make it a `BackTarget`. React Native's `BackHandler` competes with this order, so keep it out of screens under `BackProvider`.

`useExitGuard(leave => …)` asks before back leaves the app, on Android. Call it in a component inside `BackProvider`, beside the outermost navigator. Leave with the `leave` it is given: `BackHandler.exitApp()` would ask again.

## In tests

`renderRouter` replaces Reanimated by a stand-in. That is enough to test where a press leads. The native module is absent in Jest, so test going back with `router.back()`.
