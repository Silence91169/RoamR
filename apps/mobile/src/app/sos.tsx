import { ForceDark } from '@/hooks/useTheme';
import { SOSScreen } from '@/screens/SOSScreen';

export default function SOSRoute() {
  return (
    <ForceDark>
      <SOSScreen />
    </ForceDark>
  );
}
