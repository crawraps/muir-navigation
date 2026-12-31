import { use, useLayoutEffect, useRef } from 'react'
import NativeBackGesture from '../../NativeBackGesture'
import { BackContext } from './back-context'

/**
 * Calls `onExit` instead of leaving the app when back is used on the first screen; `leave` then leaves it.
 * Only Android has a back that leaves, so elsewhere it does nothing.
 */
export function useExitGuard(onExit: (leave: () => void) => void): void {
  const controller = use(BackContext)
  if (!controller) throw new Error('useExitGuard has to be used inside BackProvider.')

  const latest = useRef(onExit)
  useLayoutEffect(() => {
    latest.current = onExit
  })

  useLayoutEffect(() => {
    if (!NativeBackGesture) return
    const native = NativeBackGesture
    return controller.addExitGuard(() => latest.current(() => native.leave()))
  }, [controller])
}
