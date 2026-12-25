import { useEffect } from 'react'
import NativeBackGesture from '../../NativeBackGesture'
import type { BackController } from './back-controller'

/** Connects Android's back button and gesture. */
export function useNativeBack(controller: BackController) {
  useEffect(() => {
    if (!NativeBackGesture) return
    const native = NativeBackGesture
    const update = () => native.setEnabled(controller.isListening())
    const unsubscribe = controller.subscribe(update)
    const subscriptions = [
      native.onStart(({ edge, progress, y }) => controller.start({ edge: edge === 'right' ? 'right' : 'left', progress, y })),
      native.onProgress(event => controller.move(event)),
      native.onCancel(() => controller.cancel()),
      native.onBack(() => controller.back()),
    ]
    update()

    return () => {
      unsubscribe()
      for (const subscription of subscriptions) subscription.remove()
      native.setEnabled(false)
    }
  }, [controller])
}
