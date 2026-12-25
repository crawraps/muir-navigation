import { Pressable, StyleSheet, Text } from 'react-native'

export function Button({ label, onPress }: { label: string; onPress(): void }) {
  return (
    <Pressable accessibilityRole='button' onPress={onPress} style={styles.button}>
      <Text>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({ button: { padding: 16, borderRadius: 12, backgroundColor: '#e8def8' } })
