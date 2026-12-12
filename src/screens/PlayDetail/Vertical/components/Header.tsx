import { memo, useRef } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'

import { pop } from '@/navigation'
import StatusBar from '@/components/common/StatusBar'
import { usePlayerMusicInfo } from '@/store/player/hook'
import Text from '@/components/common/Text'
import { scaleSizeH } from '@/utils/pixelRatio'
import { HEADER_HEIGHT as _HEADER_HEIGHT, NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import commonState from '@/store/common/state'
import SettingPopup, { type SettingPopupType } from '../../components/SettingPopup'
import { useStatusbarHeight } from '@/store/common/hook'
import { Icon } from '@/components/common/Icon'
import TimeoutExitBtn from './TimeoutExitBtn'
import QueueModal, { type QueueModalType } from './QueueModal'
import { useI18n } from '@/lang'
import { useUiTokens } from '@/theme/uiTokens'

export const HEADER_HEIGHT = scaleSizeH(_HEADER_HEIGHT)

export default memo(() => {
  const t = useI18n()
  const tokens = useUiTokens()
  const statusBarHeight = useStatusbarHeight()
  const musicInfo = usePlayerMusicInfo()
  const popupRef = useRef<SettingPopupType>(null)
  const queueRef = useRef<QueueModalType>(null)

  const back = () => {
    void pop(commonState.componentIds.playDetail!)
  }

  return (
    <View
      style={{ height: HEADER_HEIGHT + statusBarHeight + 8, paddingTop: statusBarHeight }}
      nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_header}
    >
      <StatusBar />
      <View style={styles.container}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
          onPress={back}
          accessibilityLabel={t('ui_back')}
        >
          <Icon name="chevron-left" size={18} color={tokens.textPrimary} />
        </TouchableOpacity>

        <View style={styles.center}>
          <Text size={15} numberOfLines={1} color={tokens.textPrimary} style={styles.statusText}>{t('player_now_playing')}</Text>
          {musicInfo.name
            ? <Text size={11} numberOfLines={1} color={tokens.textSecondary}>{musicInfo.name}</Text>
            : null}
        </View>

        <TouchableOpacity
          style={styles.queueBtn}
          onPress={() => queueRef.current?.show()}
          accessibilityLabel={t('player_queue')}
        >
          <Icon name="list-order" size={15} color={tokens.textSecondary} />
          <Text size={11} color={tokens.textSecondary} numberOfLines={1}>{t('player_queue')}</Text>
        </TouchableOpacity>
        <TimeoutExitBtn />
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => popupRef.current?.show()}
          accessibilityLabel={t('play_detail_setting_title')}
        >
          <Icon name="slider" size={16} color={tokens.textSecondary} />
        </TouchableOpacity>
      </View>
      <SettingPopup ref={popupRef} direction="vertical" />
      <QueueModal ref={queueRef} />
    </View>
  )
})

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
    paddingHorizontal: 10,
    gap: 8,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 0.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flexGrow: 1,
    flexShrink: 1,
    justifyContent: 'center',
  },
  statusText: {
    fontWeight: '600',
  },
  queueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
