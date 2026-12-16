import { useRef, useState } from 'react'
import { TouchableOpacity, View } from 'react-native'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import Button, { type BtnType } from '@/components/common/Button'
import Modal, { type ModalType } from '@/components/common/Modal'
import { useI18n } from '@/lang'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { createStyle } from '@/utils/tools'
import { useWindowSize } from '@/utils/hooks'

const PANEL_WIDTH = 232
const PANEL_GAP = 6

const CapsuleSwitch = ({ value, onChange }: { value: boolean, onChange: (value: boolean) => void }) => {
  const tokens = useUiTokens()
  const offTrackColor = tokens.isDark ? 'rgba(255,255,255,0.22)' : 'rgba(30,35,55,0.16)'
  const onKnobColor = tokens.isDark ? '#12141A' : '#FFFFFF'

  return (
    <TouchableOpacity
      style={[
        styles.track,
        { backgroundColor: value ? tokens.accent : offTrackColor },
      ]}
      activeOpacity={0.8}
      onPress={() => { onChange(!value) }}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
    >
      <View
        style={[
          styles.knob,
          { backgroundColor: value ? onKnobColor : tokens.textSecondary },
        ]}
      />
    </TouchableOpacity>
  )
}

const SwitchItem = ({ label, value, onChange }: { label: string, value: boolean, onChange: (value: boolean) => void }) => {
  const tokens = useUiTokens()
  return (
    <View style={styles.item}>
      <Text size={13} color={tokens.textPrimary} style={styles.itemLabel} numberOfLines={1}>{label}</Text>
      <CapsuleSwitch value={value} onChange={onChange} />
    </View>
  )
}

export default () => {
  const t = useI18n()
  const tokens = useUiTokens()
  const { width: windowWidth } = useWindowSize()
  const isShowHotSearch = useSettingValue('search.isShowHotSearch')
  const isShowHistorySearch = useSettingValue('search.isShowHistorySearch')
  const btnRef = useRef<BtnType>(null)
  const modalRef = useRef<ModalType>(null)
  const [position, setPosition] = useState({ x: 0, y: 0, w: 0, h: 0 })

  const handleOpen = () => {
    btnRef.current?.measure((fx, fy, width, height, px, py) => {
      setPosition({ x: Math.ceil(px), y: Math.ceil(py), w: Math.ceil(width), h: Math.ceil(height) })
      modalRef.current?.setVisible(true)
    })
  }

  const panelRight = Math.max(windowWidth - position.x - position.w, 8)

  return (
    <>
      <Button ref={btnRef} onPress={handleOpen} style={styles.buttonWrap}>
        <View style={[styles.button, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <Icon name="setting" size={18} color={tokens.textPrimary} />
        </View>
      </Button>
      <Modal ref={modalRef}>
        <View
          style={[styles.panel, { top: position.y + position.h + PANEL_GAP, right: panelRight, backgroundColor: tokens.surfaceElevated, borderColor: tokens.border, shadowColor: tokens.shadow }]}
          onStartShouldSetResponder={() => true}
        >
          <SwitchItem
            label={t('setting_search_show_hot_search')}
            value={isShowHotSearch}
            onChange={value => { updateSetting({ 'search.isShowHotSearch': value }) }}
          />
          <View style={[styles.divider, { backgroundColor: tokens.border }]} />
          <SwitchItem
            label={t('setting_search_show_history_search')}
            value={isShowHistorySearch}
            onChange={value => { updateSetting({ 'search.isShowHistorySearch': value }) }}
          />
        </View>
      </Modal>
    </>
  )
}

const styles = createStyle({
  buttonWrap: {
    marginRight: 11,
  },
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 0.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: {
    position: 'absolute',
    width: PANEL_WIDTH,
    borderRadius: Radius.lg,
    borderWidth: 0.8,
    paddingHorizontal: 14,
    paddingVertical: 4,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 12,
  },
  itemLabel: {
    flexGrow: 1,
    flexShrink: 1,
  },
  divider: {
    height: 0.8,
  },
  track: {
    width: 42,
    height: 24,
    borderRadius: Radius.pill,
    padding: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  knob: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
})
