import { type ReactNode, useSyncExternalStore } from 'react'
import { I18nManager, StyleSheet, useWindowDimensions, View } from 'react-native'
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler'
import type { BackEdge } from '../../motion'
import { shouldFinish } from '../lib/should-finish'
import type { BackController } from '../model/back-controller'

/** How close to the edge a pan has to start. */
const EDGE_WIDTH = 24
/** How far it goes before it counts, so that taps near the edge still work. */
const SLOP = 10

/** The back gesture on iOS: a pan from the leading edge. */
export function EdgePan({ controller, children }: { controller: BackController; children: ReactNode }) {
  const { width } = useWindowDimensions()
  const enabled = useSyncExternalStore(controller.subscribe, controller.isListening)
  const edge: BackEdge = I18nManager.isRTL ? 'right' : 'left'
  const direction = edge === 'left' ? 1 : -1
  const progressOf = (translation: number) => Math.min(1, Math.max(0, (translation * direction) / width))

  const pan = usePanGesture({
    enabled,
    runOnJS: true,
    maxPointers: 1,
    hitSlop: edge === 'left' ? { left: 0, width: EDGE_WIDTH } : { right: 0, width: EDGE_WIDTH },
    activeOffsetX: SLOP * direction,
    onActivate: ({ translationX, y }) => controller.start({ edge, progress: progressOf(translationX), y }),
    onUpdate: ({ translationX, y }) => controller.move({ progress: progressOf(translationX), y }),
    onDeactivate: ({ translationX, velocityX, canceled }) => {
      if (!canceled && shouldFinish(translationX * direction, velocityX * direction, width)) controller.back()
      else controller.cancel()
    },
  })

  return (
    <GestureHandlerRootView style={styles.fill}>
      <GestureDetector gesture={pan}>
        <View collapsable={false} style={styles.fill}>
          {children}
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({ fill: { flex: 1 } })
