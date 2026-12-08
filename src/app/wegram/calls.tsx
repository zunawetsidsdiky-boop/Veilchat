import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { COMING_SOON, notice } from '@/utils/notice';
import { useSlider } from '@/wegram/motion';
import { F, useWg } from '@/wegram/theme';
import { EmptyState, NavBar, Screen, Tap } from '@/wegram/ui';

/** Figma "Telegram Calls": All / Missed segmented control. Calls arrive in a later update → empty states. */
export default function WegramCalls() {
  const c = useWg();
  const [tab, setTab] = useState<'all' | 'missed'>('all');
  const slider = useSlider(tab === 'all' ? 0 : 1);
  const seg = (
    <View style={[styles.seg, { backgroundColor: c.scheme === 'dark' ? '#2C2C2E' : '#E3E3E8' }]} accessibilityRole="tablist">
      <Animated.View pointerEvents="none" style={[styles.thumb, styles.segOn, { backgroundColor: c.scheme === 'dark' ? '#636366' : '#FFFFFF' }, slider.style]} />
      {(['all', 'missed'] as const).map((k, i) => {
        const on = tab === k;
        return (
          <View key={k} onLayout={slider.onLayout(i)} style={styles.segCell}>
          <Tap accessibilityRole="tab" accessibilityLabel={k === 'all' ? 'All' : 'Missed'} accessibilityState={{ selected: on }} onPress={() => setTab(k)} style={styles.segItem}>
            <Text style={[styles.segText, { color: c.text, fontFamily: on ? F.semi : F.regular }]}>{k === 'all' ? 'All' : 'Missed'}</Text>
          </Tap>
          </View>
        );
      })}
    </View>
  );
  return (
    <Screen list>
      <NavBar center={seg} right={{ icon: 'phonePlus', a11y: 'New Call', onPress: () => notice(...COMING_SOON.calls) }} />
      <EmptyState
          key={tab}
          icon={tab === 'all' ? 'tabCalls' : 'callOut'}
          title={tab === 'all' ? 'No recent calls' : 'No missed calls'}
          text={tab === 'all' ? 'Voice and video calls arrive in the next update. Your call history will show up here.' : 'Calls you didn’t answer will appear here.'}
        />
    </Screen>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', borderRadius: 9, padding: 2, width: 180 },
  segCell: { flex: 1 },
  segItem: { height: 28, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  thumb: { position: 'absolute', top: 2, left: 0, height: 28, borderRadius: 7 },
  segOn: { boxShadow: '0px 2px 6px rgba(0,0,0,0.12)' },
  segText: { fontSize: 13 },
});
