import { create } from 'zustand';
import { Button } from '@/components/Button';
import { Overlay } from './Overlay';
import { Txt } from '@/components/Txt';

type Ask = { title: string; body: string; yes: string; run: () => void };
const useAsk = create<{ ask: Ask | null }>(() => ({ ask: null }));
/** For steps that are hard to take back. */
export const confirm = (ask: Ask) => useAsk.setState({ ask });

export function Confirm() {
  const { ask } = useAsk();
  const close = () => useAsk.setState({ ask: null });
  return (
    <Overlay open={!!ask} title={ask?.title ?? ''} onClose={close}>
      <Txt c="sub">{ask?.body}</Txt>
      <Button label={ask?.yes ?? ''} onPress={() => { close(); ask?.run(); }} />
      <Button kind="quiet" label="Go back" onPress={close} />
    </Overlay>
  );
}
