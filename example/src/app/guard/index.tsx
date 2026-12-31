import { useLeaveQuestion } from '../../model/use-leave-question'
import { Page } from '../../ui/page'

export default function Guard() {
  useLeaveQuestion()
  return <Page hint='Back asks first, whether pressed or swiped. The screen does not move with the finger.' title='Guarded screen' />
}
