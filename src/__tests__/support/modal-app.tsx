import { act, screen, within } from '@testing-library/react-native'
import { renderRouter } from 'expo-router/testing-library'
import { type ReactNode, StrictMode, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { ModalOutlet, type TabsState, useTabs } from '../..'
import { BackProvider, type BackTarget } from '../../back'
import { Stack, Tabs } from '../../expo-router'
import type { ModalFrameProps } from '../../modal'

type FrameName = 'tabs' | 'page'
type Routes = Parameters<typeof renderRouter>[0]

/** What each frame was last given, and how often one was mounted. */
export const frames: { tabs: ModalFrameProps | null; page: ModalFrameProps | null; mounts: number } = { tabs: null, page: null, mounts: 0 }

const Frame = {
  tabs: (props: ModalFrameProps) => <TestFrame name='tabs' {...props} />,
  page: (props: ModalFrameProps) => <TestFrame name='page' {...props} />,
}

function TestFrame({ name, ...props }: ModalFrameProps & { name: FrameName }) {
  frames[name] = props
  useEffect(() => {
    frames.mounts += 1
    return () => {
      frames[name] = null
    }
  }, [name])
  return <View testID={`${name} frame`}>{props.children}</View>
}

let tabs: TabsState
/** A press on a tab in the bar. */
export const selectTab = (name: string) => act(async () => tabs.select(name))

export let showTabsOutlet: (shown: boolean) => void

function TabsLayout({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(true)
  showTabsOutlet = setShown
  tabs = useTabs()
  return (
    <View>
      {children}
      {shown && <ModalOutlet frame={Frame.tabs} />}
    </View>
  )
}

function PlainLayout({ children }: { children: ReactNode }) {
  tabs = useTabs()
  return <View>{children}</View>
}

export type ModalAppOptions = {
  initialUrl?: string
  anchor?: boolean
  outlets?: 'both' | 'page' | 'none'
  backProvider?: boolean
  targets?: readonly BackTarget[]
  strict?: boolean
  /** More screens, or others in place of these. */
  routes?: Extract<Routes, Record<string, unknown>>
}

/** Tabs with an outlet in their layout, beside another outlet for the whole page. */
export async function showModalApp({ initialUrl = '/', anchor = true, outlets = 'both', backProvider = true, targets, strict = false, routes = {} }: ModalAppOptions = {}) {
  Object.assign(frames, { tabs: null, page: null, mounts: 0 })

  const page = (
    <>
      <Stack>
        <Stack.Screen name='item/[id]' options={{ presentation: 'modal' }} />
        <Stack.Screen name='other' options={{ presentation: 'modal' }} />
        <Stack.Screen name='loose' options={{ presentation: 'modal', keep: false }} />
        <Stack.Screen name='guarded' options={{ presentation: 'modal' }} />
        <Stack.Screen name='wizard' options={{ presentation: 'modal' }} />
      </Stack>
      {outlets !== 'none' && <ModalOutlet frame={Frame.page} />}
    </>
  )
  const app = backProvider ? <BackProvider targets={targets}>{page}</BackProvider> : page
  const renderLayout = () => (strict ? <StrictMode>{app}</StrictMode> : app)

  return renderRouter(
    {
      _layout: anchor ? { default: renderLayout, unstable_settings: { anchor: '(tabs)' } } : renderLayout,
      '(tabs)/_layout': () => <Tabs layout={outlets === 'both' ? TabsLayout : PlainLayout} />,
      '(tabs)/index': () => <Text>home</Text>,
      '(tabs)/search/_layout': () => (
        <Stack>
          <Stack.Screen name='filter' options={{ presentation: 'modal' }} />
        </Stack>
      ),
      '(tabs)/search/index': () => <Text>search</Text>,
      '(tabs)/search/filter': () => <Text>filter</Text>,
      '(tabs)/search/more': () => <Text>more</Text>,
      about: () => <Text>about</Text>,
      'item/[id]': () => <Text>item</Text>,
      other: () => <Text>other</Text>,
      loose: () => <Text>loose</Text>,
      guarded: () => <Text>guarded</Text>,
      'wizard/_layout': {
        default: () => (
          <Stack>
            <Stack.Screen name='help' options={{ presentation: 'modal' }} />
          </Stack>
        ),
        unstable_settings: { anchor: 'index' },
      },
      'wizard/help': () => <Text>help</Text>,
      'wizard/index': () => <Text>step one</Text>,
      'wizard/two': () => <Text>step two</Text>,
      ...routes,
    },
    { initialUrl },
  )
}

/** Whether a frame holds a text, covered or not. */
export function isIn(name: FrameName, text: string | RegExp): boolean {
  const frame = screen.queryByTestId(`${name} frame`)
  return frame !== null && within(frame).queryByText(text, { includeHiddenElements: true }) !== null
}

/** Tells the library that the frame has finished closing. */
export const closed = (name: FrameName) => act(async () => frames[name]?.onClosed())
