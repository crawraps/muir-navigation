import { Pressable, StyleSheet, Text } from 'react-native'

export type RowProps = { label: string; hint?: string; selected?: boolean; onPress(): void }

export function Row({ label, hint, selected, onPress }: RowProps) {
  return (
    <Pressable accessibilityRole='button' accessibilityState={{ selected }} onPress={onPress} style={[styles.row, selected && styles.selected]}>
      <Text style={styles.label}>{label}</Text>
      {hint !== undefined && <Text style={styles.hint}>{hint}</Text>}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { gap: 4, padding: 16, borderRadius: 12, backgroundColor: '#f3edf7' },
  selected: { backgroundColor: '#d0bcff' },
  label: { fontSize: 16 },
  hint: { fontSize: 13, color: '#49454f' },
})
