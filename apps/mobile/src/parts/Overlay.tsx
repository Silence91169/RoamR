import { type ReactNode, useEffect, useRef } from 'react';
import { Modal, Platform } from 'react-native';
import { Sheet } from '@/components/Sheet';
import { useCall } from '@/lib/voice/engine';
import { Toast } from './Toast';

/**
 * A sheet over the whole screen. In a browser this is always a modal, which keeps the keyboard
 * inside it and closes on Escape. On a phone, only sheets opened from inside something that
 * scrolls (`nested`) need one: iOS can refuse to open a modal while another is closing.
 */
export function Overlay({ nested, ...props }: { open: boolean; title: string; onClose: () => void; footer?: ReactNode; nested?: boolean; children: ReactNode }) {
  const ringing = useCall((s) => s.incoming?.id);
  const close = useRef(props.onClose);
  const trigger = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  close.current = props.onClose;
  if (Platform.OS === 'web' && typeof document !== 'undefined' && props.open && !wasOpen.current) {
    // Save focus before the browser modal moves it inside the sheet.
    const focused = document.activeElement;
    trigger.current = focused instanceof HTMLElement ? focused : null;
  }
  wasOpen.current = props.open;
  const restoreFocus = () => {
    if (!wasOpen.current && trigger.current?.isConnected) trigger.current.focus({ preventScroll: true });
  };
  // A ringing call is shown under modals, so make way for it.
  useEffect(() => { if (ringing) close.current(); }, [ringing]);
  if (Platform.OS !== 'web' && !nested) return <Sheet {...props} />;
  return <Modal visible={props.open} transparent animationType="none" onRequestClose={props.onClose} onDismiss={restoreFocus}><Sheet {...props} /><Toast /></Modal>;
}
