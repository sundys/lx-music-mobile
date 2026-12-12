import { memo, useRef } from 'react'
import { TouchableOpacity, View } from 'react-native'
import { Icon } from '@/components/common/Icon'
import Image from '@/components/common/Image'
import Text from '@/components/common/Text'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'

interface MenuPosition {
  x: number
  y: number
  w: number
  h: number
}

interface Props {
  musicInfo: LX.Music.MusicInfo
  onPress?: () => void
  onPlay?: () => void
  onMore?: (position: MenuPosition) => void
  /** 显示正在播放状态 */
  isPlaying?: boolean
  /** 右侧播放按钮文案（例如下载页显示进度） */
  hideMore?: boolean
  children?: React.ReactNode
}

const PIC_SIZE = 50

/**
 * 全局统一的歌曲行：封面 + 两行文本 + 播放 + 更多。
 * 只负责展示和回调，业务动作由调用方复用原有 action。
 */
export default memo(({
  musicInfo,
  onPress,
  onPlay,
  onMore,
  isPlaying = false,
  hideMore = false,
  children,
}: Props) => {
  const tokens = useUiTokens()
  const t = useI18n()
  const pic = musicInfo.meta?.picUrl ?? null
  const moreRef = useRef<TouchableOpacity>(null)

  const handleMore = () => {
    moreRef.current?.measure((fx, fy, width, height, px, py) => {
      onMore?.({
        x: Math.ceil(px),
        y: Math.ceil(py),
        w: Math.ceil(width),
        h: Math.ceil(height),
      })
    })
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.main} activeOpacity={0.7} onPress={onPress}>
        <View style={styles.picWrap}>
          <Image url={pic} style={styles.pic} />
          {isPlaying
            ? (
                <View style={[styles.playingMask, { backgroundColor: tokens.accentSoft }]}>
                  <Icon name="pause" size={16} color={tokens.accentText} />
                </View>
              )
            : null}
        </View>
        <View style={styles.info}>
          <Text
            numberOfLines={1}
            size={15}
            color={isPlaying ? tokens.accentText : tokens.textPrimary}
            style={styles.name}
          >{musicInfo.name}</Text>
          <Text numberOfLines={1} size={12} color={tokens.textSecondary} style={styles.singer}>
            {musicInfo.singer || musicInfo.meta?.albumName || '未知歌手'}
          </Text>
          {children}
        </View>
      </TouchableOpacity>
      {onPlay
        ? (
            <TouchableOpacity
              style={styles.iconBtn}
              activeOpacity={0.6}
              onPress={onPlay}
              accessibilityLabel={isPlaying ? t('pause') : t('play')}
            >
              <Icon name={isPlaying ? 'pause' : 'play-outline'} size={20} color={tokens.textPrimary} />
            </TouchableOpacity>
          )
        : null}
      {onMore && !hideMore
        ? (
            <TouchableOpacity
              ref={moreRef}
              style={styles.iconBtn}
              activeOpacity={0.6}
              onPress={handleMore}
              accessibilityLabel={t('ui_more')}
            >
              <Icon name="dots-vertical" size={18} color={tokens.textSecondary} />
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
    minHeight: 64,
    paddingVertical: 7,
  },
  main: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  picWrap: {
    width: PIC_SIZE,
    height: PIC_SIZE,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  pic: {
    width: PIC_SIZE,
    height: PIC_SIZE,
    borderRadius: Radius.md,
  },
  playingMask: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flexGrow: 1,
    flexShrink: 1,
    paddingLeft: 12,
    paddingRight: 8,
    justifyContent: 'center',
  },
  name: {
    fontWeight: '600',
  },
  singer: {
    marginTop: 3,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
