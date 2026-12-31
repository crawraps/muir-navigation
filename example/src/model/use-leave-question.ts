import { usePreventRemove } from 'expo-router'
import { Alert } from 'react-native'

export function useLeaveQuestion() {
  usePreventRemove(true, ({ repeat }) => {
    Alert.alert('Leave this screen?', undefined, [{ text: 'Stay' }, { text: 'Leave', onPress: repeat }])
  })
}
