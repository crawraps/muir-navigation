import { router } from 'expo-router'
import { useState } from 'react'
import { Button } from '../ui/button'

export default function Home() {
  const [count, setCount] = useState(0)

  return (
    <>
      <Button label={`Pressed ${count} times`} onPress={() => setCount(count + 1)} />
      <Button label='Open a screen' onPress={() => router.push('/details')} />
      <Button label='Open a guarded screen' onPress={() => router.push('/guarded')} />
    </>
  )
}
