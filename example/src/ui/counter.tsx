import { useState } from 'react'
import { Row } from './row'

/** Shows whether a screen kept its state. */
export function Counter() {
  const [count, setCount] = useState(0)
  return <Row hint='Lost when the screen is let go of.' label={`Pressed ${count} times`} onPress={() => setCount(count + 1)} />
}
