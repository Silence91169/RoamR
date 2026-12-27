import { ForceDark } from '@/hooks/useTheme';
import { SOSScreen } from '@/demo/screens/SOSScreen';

export default function SOSRoute() {
  return (
    <ForceDark>
      <SOSScreen />
    </ForceDark>
  );
}
