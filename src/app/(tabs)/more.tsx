import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';

import { TabHeader } from '@/components/TabHeader';
import { Icon } from '@/components/icons/Icon';
import { SettingsSkeleton } from '@/components/motion/Skeleton';
import { SettingDivider, SettingRow } from '@/components/settings/SettingRow';
import { Pressable } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { logout } from '@/auth/session';
import { setShowOnline } from '@/p2p/engine';
import { useReveal } from '@/hooks/useHydrated';
import { LANGUAGES, useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { layoutStyles } from '@/theme/layoutStyles';
import { metrics } from '@/theme/metrics';
import { motion } from '@/theme/motion';
import { layers, radius, shadows } from '@/theme/tokens';
import { SwitchToWegramCard } from '@/wegram/SwitchCard';
import { useTurn } from '@/motion/kit';
import { confirmAction } from '@/utils/notice';

const S = metrics.settings;
const D = S.dropdown;

/** Frames: More_9 (light) / More_20 (dark). */
export default function MoreScreen() {
  const { colors, scheme } = useTheme();
  const s = useSettings();
  const [langOpen, setLangOpen] = useState(false);
  const ready = useReveal('more');
  const chevTurn = useTurn(langOpen, 180);

  return (
    <View style={[layoutStyles.fill, { backgroundColor: colors.bg }]}>
      <TabHeader />
      {!ready ? (
        <View style={styles.content}>
          <SettingsSkeleton rows={12} />
        </View>
      ) : (
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SwitchToWegramCard />
        <View style={styles.lang}>
          <SettingRow i={0}
            icon="Outline_TextSquare"
            label="Language"
            right={
              <Pressable
                accessibilityLabel={`Language: ${s.language}. Change language`}
                accessibilityState={{ expanded: langOpen }}
                feedback="chip"
                onPress={() => setLangOpen((v) => !v)}
                style={[styles.dropdown, { borderColor: colors.fieldBorder }]}>
                <Text variant="16/semiBold">{s.language}</Text>
                <Animated.View style={chevTurn}>
                  <Icon name="Outline_AltArrowDown" size={D.icon} color={colors.icon} />
                </Animated.View>
              </Pressable>
            }
          />
          {langOpen ? (
            <Animated.View entering={FadeInDown.duration(motion.popup)} exiting={FadeOut.duration(motion.popup)} style={[styles.menu, { backgroundColor: colors.popupBg }]} accessibilityRole="menu">
              {LANGUAGES.map((l) => (
                <Pressable
                  key={l}
                  accessibilityLabel={l}
                  accessibilityRole="menuitem"
                  accessibilityState={{ selected: l === s.language }}
                  feedback="row"
                  onPress={() => {
                    s.setLanguage(l);
                    setLangOpen(false);
                  }}
                  style={[styles.menuItem, l === s.language ? { backgroundColor: colors.popupItemPressed } : null]}>
                  <Text variant="16/regular">{l}</Text>
                </Pressable>
              ))}
            </Animated.View>
          ) : null}
        </View>
        <SettingRow i={1} icon="Outline_Moon" label="Dark Mode" toggle={{ value: scheme === 'dark', onChange: (v) => s.setThemeOverride(v ? 'dark' : 'light') }} />
        <SettingRow i={2} icon="Outline_VolumeLoud" label="Mute Notification" toggle={{ value: s.muteAll, onChange: (v) => s.set('muteAll', v) }} />
        <SettingRow i={3} icon="Outline_Bell" label="Custom Notification" onPress={() => router.push('/notifications')} />
        <SettingDivider i={4} />
        <SettingRow i={5} icon="Outline_UserHeartRounded" label="Invite Friends" onPress={() => router.push('/invite')} />
        <SettingRow i={6} icon="Outline_UsersGroupTwoRounded" label="Joined Groups" onPress={() => router.navigate('/groups')} />
        <SettingRow i={7} icon="Outline_DownloadMinimalistic" label="Chat Backup" hint="Back up friends, groups and messages to your account" onPress={() => router.push('/backup')} />
        <SettingRow i={8}
          icon="Outline_Eye"
          label="Hide Chat History"
          hint="Hides message previews in the chat list"
          toggle={{ value: s.hideHistory, onChange: (v) => s.set('hideHistory', v) }}
          onPress={() => s.set('hideHistory', !s.hideHistory)}
          chevron={false}
        />
        <SettingRow i={9}
          icon="Outline_ClockCircle"
          label="Show Online Status"
          hint="Contacts see when you’re online and when you were last seen. Turning it off hides theirs from you too."
          toggle={{ value: s.showOnline, onChange: setShowOnline }}
          onPress={() => setShowOnline(!s.showOnline)}
          chevron={false}
        />
        <SettingRow i={10}
          icon="Outline_ShieldUser"
          label="Security"
          hint="Opens security settings"
          toggle={{
            value: s.security.enabled,
            onChange: (v) => {
              // turning security on without any method set up goes straight to the setup screen
              if (v && !s.security.pin && !s.security.face && !s.security.fingerprint) router.push('/security');
              else s.setSecurity({ enabled: v });
            },
          }}
          onPress={() => router.push('/security')}
        />
        <SettingRow i={11} icon="Outline_Notes" label="Term of Service" onPress={() => router.push('/terms')} />
        <SettingRow i={12} icon="Outline_Layers" label="About App" onPress={() => router.push('/about')} />
        <SettingRow i={13} icon="Outline_QuestionCircle" label="Help Center" onPress={() => router.push('/help')} />
        <SettingRow i={14} icon="Outline_Logout3" label="Logout" danger onPress={() => void confirmAction('Log out?', 'Your chats stay encrypted on this device and come back when you sign in again.', 'Log out').then((ok) => ok && void logout())} />
      </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: S.tabTop, paddingBottom: metrics.page.bottomPad, gap: S.gap },
  lang: { zIndex: layers.dropdown },
  dropdown: { width: D.width, height: D.height, borderWidth: metrics.addFriend.field.border, borderRadius: radius.sm, paddingHorizontal: D.padX, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  menu: { position: 'absolute', top: '100%', right: metrics.frame.margin, width: D.width, marginTop: metrics.sheet.menuGap, borderRadius: radius.sm, boxShadow: shadows.popup, overflow: 'hidden' },
  menuItem: { height: metrics.chats.popup.item, paddingHorizontal: D.padX, justifyContent: 'center' },
});
