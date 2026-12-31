import { useLeaveQuestion } from '../../model/use-leave-question'
import { Page } from '../../ui/page'

export default function Guarded() {
  useLeaveQuestion()
  return <Page hint='Back asks first. Pressing outside does nothing.' inSheet title='Guarded' />
}
