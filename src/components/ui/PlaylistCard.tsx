import { memo } from 'react'
import { TouchableOpacity, View } from 'react-native'
import Image from '@/components/common/Image'
import Text from '@/components/common/Text'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { createStyle } from '@/utils/tools'

interface Props {
  /** 卡片宽度，由外部按屏幕宽度计算 */
  width: number
  name: string
  pic?: string | null
  subtitle?: string
  onPress?: () => void
  /** 右上角角标，例如歌曲数量 */
  badge?: React.ReactNode
}

/** 方形歌单卡片：封面 + 名称 + 说明 */
export default memo(({ width, name, pic, subtitle, onPress, badge }: Props) => {
  const tokens = useUiTokens()
  return (
    <TouchableOpacity
      style={[styles.container, { width }]}
      activeOpacity={0.8}
      onPress={onPress}
    >
      <View style={styles.picWrap}>
        <Image url={pic ?? null} style={[styles.pic, { width, height: width, borderRadius: Radius.lg }]} />
        {badge ? <View style={styles.badge}>{badge}</View> : null}
      </View>
      <Text size={14} numberOfLines={1} style={styles.name} color={tokens.textPrimary}>{name}</Text>
      {subtitle
        ? <Text size={11} numberOfLines={1} color={tokens.textSecondary} style={styles.subtitle}>{subtitle}</Text>
        : null}
    </TouchableOpacity>
  )
})

const styles = createStyle({
  container: {
    flexGrow: 0,
    flexShrink: 0,
  },
  picWrap: {
    position: 'relative',
  },
  pic: {
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
  badge: {
    position: 'absolute',
    right: 6,
    top: 6,
  },
  name: {
    marginTop: 8,
    fontWeight: '600',
  },
  subtitle: {
    marginTop: 2,
  },
})
