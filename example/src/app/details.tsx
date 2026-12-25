import { router } from 'expo-router'
import { Text } from 'react-native'
import { Button } from '../ui/button'

export default function Details() {
  return (
    <>
      <Text>Swipe back slowly, then let go or return to the edge.</Text>
      <Button label='Open another' onPress={() => router.push('/details')} />
      <Button label='Replace with a guarded screen' onPress={() => router.replace('/guarded')} />
    </>
  )
}
