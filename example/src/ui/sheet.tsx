import type { ModalFrameProps } from '@uilim/navigation'
import { useEffect, useRef } from 'react'
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { addSheet } from '../model/open-sheets'

/** A frame made by hand. One from a UI library fits in the same way. */
export function Sheet({ open, dismissible, backCloses, onBack, onDismiss, onClosed, children }: ModalFrameProps) {
  const { height } = useWindowDimensions()
  /** 0 out of sight, 1 open. */
  const shown = useSharedValue(0)
  /** How far a back gesture has come. */
  const pulled = useSharedValue(0)

  const latest = useRef({ backCloses, onBack, onClosed })
  useEffect(() => {
    latest.current = { backCloses, onBack, onClosed }
  })

  useEffect(() => {
    const close = () => latest.current.onClosed()
    if (open) pulled.value = withTiming(0)
    shown.value = withTiming(open ? 1 : 0, { duration: 250 }, finished => {
      if (finished && !open) scheduleOnRN(close)
    })
  }, [open, shown, pulled])

  useEffect(() => {
    if (!open) return
    return addSheet({
      back: () => latest.current.onBack(),
      preview() {
        if (!latest.current.backCloses) return null
        return {
          progress: progress => {
            pulled.value = progress
          },
          commit: () => latest.current.onBack(),
          cancel: () => {
            pulled.value = withTiming(0)
          },
        }
      },
    })
  }, [open, pulled])

  const scrim = useAnimatedStyle(() => ({ opacity: shown.value * 0.4 }))
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - shown.value * (1 - pulled.value * 0.15)) * height }] }))

  return (
    <View accessibilityViewIsModal={open} pointerEvents={open ? 'auto' : 'none'} style={styles.host}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, scrim]}>
        <Pressable accessibilityLabel='Close' disabled={!dismissible} onPress={onDismiss} style={styles.fill} />
      </Animated.View>
      <Animated.View style={[styles.panel, panel]}>{children}</Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  host: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  scrim: { backgroundColor: '#000000' },
  fill: { flex: 1 },
  // A height of its own, since a stack inside has none
  panel: { height: '70%', overflow: 'hidden', borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: '#ffffff' },
})
