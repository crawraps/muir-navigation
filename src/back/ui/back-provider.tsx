import { type ReactNode, useLayoutEffect, useState } from 'react'
import { Platform } from 'react-native'
import { BackContext } from '../model/back-context'
import { createBackController } from '../model/back-controller'
import type { BackTarget } from '../model/types'
import { useNativeBack } from '../model/use-native-back'
import { EdgePan } from './edge-pan'

export type BackProviderProps = {
  /** What takes back before the screens do, in order. Keep the array the same between renders. */
  targets?: readonly BackTarget[]
  children: ReactNode
}

const NO_TARGETS: readonly BackTarget[] = []

/** Brings back to the screens inside, with a preview that follows the finger. Put one around the outermost navigator. */
export function BackProvider({ targets = NO_TARGETS, children }: BackProviderProps) {
  const [controller] = useState(createBackController)
  useLayoutEffect(() => controller.setTargets(targets), [controller, targets])
  useNativeBack(controller)

  return <BackContext value={controller}>{Platform.OS === 'ios' ? <EdgePan controller={controller}>{children}</EdgePan> : children}</BackContext>
}
