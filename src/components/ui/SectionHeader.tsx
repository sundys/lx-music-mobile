import { memo } from 'react'
import { TouchableOpacity, View } from 'react-native'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { useUiTokens } from '@/theme/uiTokens'
import { createStyle } from '@/utils/tools'

interface Props {
  title: string
  /** 「更多 >」文案 */
  moreText?: string
  onMore?: () => void
}

export default memo(({ title, moreText, onMore }: Props) => {
  const tokens = useUiTokens()
  return (
    <View style={styles.container}>
      <Text size={19} style={styles.title} color={tokens.textPrimary} numberOfLines={1}>{title}</Text>
      {onMore
        ? (
            <TouchableOpacity style={styles.more} activeOpacity={0.7} onPress={onMore}>
              <Text size={12} color={tokens.textSecondary}>{moreText ?? '更多'}</Text>
              <Icon name="chevron-right" size={11} color={tokens.textSecondary} />
            </TouchableOpacity>
          )
        : null}
    </View>
  )
})

const styles = createStyle({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 22,
    paddingBottom: 12,
    gap: 12,
  },
  title: {
    fontWeight: '700',
    flexGrow: 1,
    flexShrink: 1,
  },
  more: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 6,
    paddingLeft: 12,
  },
})
