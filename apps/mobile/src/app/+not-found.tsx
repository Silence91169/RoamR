import { router } from 'expo-router';
import { Empty, Header, Screen } from '@/parts/Screen';

export default function NotFound() {
  return <Screen header={<Header back title="Page not found" />}><Empty title="This link does not lead anywhere" body="It may be mistyped or out of date." action="Go to RoamR" onPress={() => router.replace('/')} /></Screen>;
}
