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
  close.current = props.onClose;
  // A ringing call is shown under modals, so make way for it.
  useEffect(() => { if (ringing) close.current(); }, [ringing]);
  if (Platform.OS !== 'web' && !nested) return <Sheet {...props} />;
  return <Modal visible={props.open} transparent animationType="none" onRequestClose={props.onClose}><Sheet {...props} /><Toast /></Modal>;
}
