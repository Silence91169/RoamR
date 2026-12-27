import { Redirect } from 'expo-router';
import { useSession } from '@/store/session';

export default function Index() {
  return <Redirect href={useSession((s) => s.state) === 'in' ? '/home' : '/welcome'} />;
}
