import { usePreventRemove } from 'expo-router'
import { Alert, Text } from 'react-native'

export default function Guarded() {
  usePreventRemove(true, ({ repeat }) => {
    Alert.alert('Leave this screen?', undefined, [{ text: 'Stay' }, { text: 'Leave', onPress: repeat }])
  })

  return <Text>Back asks first, and shows no preview.</Text>
}
