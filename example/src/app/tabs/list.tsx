import { useScrollToTop } from 'expo-router'
import { useRef } from 'react'
import { FlatList, StyleSheet, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const items = Array.from({ length: 200 }, (_, index) => `Line ${index + 1}`)

export default function List() {
  const list = useRef<FlatList<string>>(null)
  useScrollToTop(list)
  const { top } = useSafeAreaInsets()
  return (
    <FlatList
      contentContainerStyle={[styles.content, { paddingTop: top + 24 }]}
      data={items}
      keyExtractor={item => item}
      ListHeaderComponent={<Text>Scroll down, visit another tab and return: the list is where it was. Press List again to go to the top.</Text>}
      ref={list}
      renderItem={({ item }) => <Text style={styles.item}>{item}</Text>}
      style={styles.list}
    />
  )
}

const styles = StyleSheet.create({ list: { flex: 1, backgroundColor: '#ffffff' }, content: { padding: 24 }, item: { paddingVertical: 12 } })
