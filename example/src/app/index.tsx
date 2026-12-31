import { type Href, router } from 'expo-router'
import { Page } from '../ui/page'
import { Row } from '../ui/row'

const features: Array<{ href: Href; label: string; hint: string }> = [
  { href: '/stack', label: 'Stack', hint: 'Swipe back slowly: the screen follows the finger, and the one below shows.' },
  { href: '/guard', label: 'Guarded screen', hint: 'Back asks first, and shows no preview.' },
  { href: '/tabs', label: 'Tabs', hint: 'Each tab keeps its place. Press the open one again to return to its start.' },
  { href: '/modals', label: 'Modals', hint: 'Screens in a sheet over the tabs, each with its own address.' },
  { href: '/exit', label: 'Exit guard', hint: 'Back on this list asks before it leaves the app.' },
  { href: '/motion', label: 'Motion', hint: 'Less motion, none, or a slower one.' },
]

export default function List() {
  return (
    <Page title='Uilim Navigation'>
      {features.map(({ href, label, hint }) => (
        <Row hint={hint} key={label} label={label} onPress={() => router.push(href)} />
      ))}
    </Page>
  )
}
