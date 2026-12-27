import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, ReduceMotion, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { Icon } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

const CURVE = Easing.bezier(0.32, 0.72, 0, 1);

/** Bottom sheet rendered inside the current screen. */
export function Sheet({ open, title, onClose, footer, children }: { open: boolean; title: string; onClose: () => void; footer?: ReactNode; children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  if (!open) return null;
  return (
    <View style={styles.host} accessibilityViewIsModal>
      <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} style={StyleSheet.absoluteFill}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={styles.scrim} />
      </Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} pointerEvents="box-none" style={styles.wrap}>
        <Animated.View
          entering={SlideInDown.duration(300).easing(CURVE).reduceMotion(ReduceMotion.System)}
          exiting={SlideOutDown.duration(200)}
          style={[styles.sheet, { backgroundColor: theme.surface, paddingBottom: Math.max(insets.bottom, 28) }]}
        >
          <View style={[styles.handle, { backgroundColor: theme.border }]} />
          <View style={styles.head}>
            <Txt v="heading" role="heading">{title}</Txt>
            <Press onPress={onClose} accessibilityLabel="Close" style={styles.close}>
              <Icon name="close" color={theme.sub} />
            </Press>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
          {footer && <View style={styles.footer}>{footer}</View>}
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

/** The same sheet, opened from inside something that scrolls, where it still has to cover the whole screen. */
export function Overlay(props: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  return <Modal visible={props.open} transparent animationType="none" onRequestClose={props.onClose}><Sheet {...props} /></Modal>;
}

const styles = StyleSheet.create({
  host: { ...StyleSheet.absoluteFill, zIndex: 50 },
  scrim: { flex: 1, backgroundColor: 'rgba(5,10,15,0.6)' },
  wrap: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  sheet: { maxHeight: '88%', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: 4 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 20, paddingRight: 8 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, gap: 16 },
  footer: { paddingHorizontal: 20, paddingTop: 8 },
});
