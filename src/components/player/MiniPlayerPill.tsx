import { memo, useMemo, useRef } from 'react'
import { PanResponder, Pressable, TouchableOpacity, View } from 'react-native'
import { Icon } from '@/components/common/Icon'
import { useI18n } from '@/lang'
import { useIsPlay, usePlayerMusicInfo } from '@/store/player/hook'
import { playNext, playPrev, togglePlay } from '@/core/player/player'
import { navigations } from '@/navigation'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { createStyle } from '@/utils/tools'
import { useKeyboard } from '@/utils/hooks'
import { useBgPic } from '@/store/common/hook'
import { useSettingValue } from '@/store/setting/hook'

const BTN_SIZE = 44
const PILL_HEIGHT = 52
const PILL_PADDING = 6
const PILL_GAP = 2
const PILL_WIDTH = BTN_SIZE * 3 + PILL_PADDING * 2 + PILL_GAP * 2

const handlePlayPrev = () => {
  void playPrev()
}
const handlePlayNext = () => {
  void playNext()
}

/**
 * 歌曲列表页底部胶囊 Mini Player：
 * 与首页胶囊导航同一套玻璃视觉，居中悬浮；包含上一首 / 播放暂停 / 下一首；
 * 点击胶囊空白区域或上滑打开全屏播放器。
 */
export default memo(({ componentId }: { componentId: string }) => {
  const tokens = useUiTokens()
  const t = useI18n()
  const musicInfo = usePlayerMusicInfo()
  const isPlay = useIsPlay()
  const { keyboardShown } = useKeyboard()
  const autoHide = useSettingValue('common.autoHidePlayBar')
  const dynamicBg = !!useBgPic()
  const openedRef = useRef(false)

  const openPlayer = () => {
    navigations.pushPlayDetailScreen(componentId, true)
  }

  const panResponder = useMemo(() => {
    const shouldStartSwipe = (_: unknown, gesture: { dy: number, dx: number }) => {
      return gesture.dy < -4 && Math.abs(gesture.dy) > Math.abs(gesture.dx) * 1.2
    }
    const tryOpen = (dy: number) => {
      if (openedRef.current) return
      if (dy > -20) return
      openedRef.current = true
      openPlayer()
    }

    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: shouldStartSwipe,
      onMoveShouldSetPanResponderCapture: shouldStartSwipe,
      onPanResponderGrant: () => {
        openedRef.current = false
      },
      onPanResponderMove: (_, gesture) => {
        tryOpen(gesture.dy)
      },
      onPanResponderRelease: (_, gesture) => {
        tryOpen(gesture.dy)
        openedRef.current = false
      },
      onPanResponderTerminate: () => {
        openedRef.current = false
      },
      onPanResponderTerminationRequest: () => false,
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [componentId])

  // 仅在真正播放时显示，未播放时隐藏
  if (!musicInfo.id || !isPlay) return null
  if (autoHide && keyboardShown) return null

  return (
    <View style={styles.container} pointerEvents="box-none">
      <View
        {...panResponder.panHandlers}
        style={[
          styles.pill,
          {
            backgroundColor: dynamicBg ? 'rgba(20,22,30,0.62)' : tokens.glassStrong,
            borderColor: dynamicBg ? 'rgba(255,255,255,0.16)' : tokens.glassBorder,
            shadowColor: dynamicBg ? 'rgba(0,0,0,0.5)' : tokens.shadow,
          },
        ]}
      >
        <Pressable
          style={styles.pillTapArea}
          onPress={openPlayer}
          accessibilityLabel={t('player_now_playing')}
        />
        <TouchableOpacity
          style={styles.btn}
          activeOpacity={0.6}
          onPress={handlePlayPrev}
          accessibilityLabel={t('play_prev')}
        >
          <Icon name="prevMusic" size={22} color={dynamicBg ? '#FFFFFF' : tokens.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, styles.playBtn, { backgroundColor: dynamicBg ? 'rgba(255,255,255,0.16)' : tokens.accentSoft }]}
          activeOpacity={0.6}
          onPress={togglePlay}
          accessibilityLabel={isPlay ? t('pause') : t('play')}
        >
          <Icon name={isPlay ? 'pause' : 'play'} size={22} color={dynamicBg ? '#FFFFFF' : tokens.accentText} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.btn}
          activeOpacity={0.6}
          onPress={handlePlayNext}
          accessibilityLabel={t('play_next')}
        >
          <Icon name="nextMusic" size={22} color={dynamicBg ? '#FFFFFF' : tokens.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  )
})

const styles = createStyle({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 16,
    zIndex: 20,
    alignItems: 'center',
  },
  pill: {
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    borderRadius: Radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: PILL_PADDING,
    gap: PILL_GAP,
    elevation: 8,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
  },
  pillTapArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderRadius: Radius.pill,
  },
  btn: {
    width: BTN_SIZE,
    height: BTN_SIZE,
    borderRadius: BTN_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
})
