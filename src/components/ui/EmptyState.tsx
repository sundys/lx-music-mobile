import { memo } from 'react'
import { TouchableOpacity, View } from 'react-native'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { createStyle } from '@/utils/tools'

interface Props {
  icon?: string
  text: string
  /** 次要说明 */
  desc?: string
  compact?: boolean
  actionText?: string
  onAction?: () => void
}

/** 统一的空状态 / 加载失败占位 */
export default memo(({ icon = 'music_time', text, desc, compact = false, actionText, onAction }: Props) => {
  const tokens = useUiTokens()
  return (
    <View style={[styles.container, compact ? styles.compact : null]}>
      <View style={[styles.iconWrap, { backgroundColor: tokens.accentSoft }]}>
        <Icon name={icon} size={22} color={tokens.accentText} />
      </View>
      <Text size={14} color={tokens.textSecondary} style={styles.text}>{text}</Text>
      {desc ? <Text size={11} color={tokens.textMuted} style={styles.desc}>{desc}</Text> : null}
      {actionText && onAction
        ? (
            <TouchableOpacity
              style={[styles.action, { backgroundColor: tokens.accentSoft, borderColor: tokens.border }]}
              onPress={onAction}
            >
              <Text size={13} color={tokens.accentText}>{actionText}</Text>
            </TouchableOpacity>
          )
        : null}
    </View>
  )
})

const styles = createStyle({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    paddingHorizontal: 20,
  },
  compact: {
    paddingVertical: 20,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  text: {
    textAlign: 'center',
  },
  desc: {
    textAlign: 'center',
    marginTop: 4,
  },
  action: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: 0.8,
  },
})
