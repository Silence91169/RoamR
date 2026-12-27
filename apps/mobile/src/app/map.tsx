import { ForceDark } from '@/hooks/useTheme';
import { MapScreen } from '@/screens/MapScreen';

export default function MapRoute() {
  return (
    <ForceDark>
      <MapScreen />
    </ForceDark>
  );
}
