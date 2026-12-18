import { memo, useCallback, useEffect, useMemo, useRef } from 'react'
import { Animated, Easing, PanResponder, Pressable, TouchableOpacity, View } from 'react-native'
import Image from '@/components/common/Image'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { useI18n } from '@/lang'
import { setNavActiveId } from '@/core/common'
import { useBgPic, useNavActiveId } from '@/store/common/hook'
import { useIsPlay, usePlayerMusicInfo } from '@/store/player/hook'
import { togglePlay } from '@/core/player/player'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { createStyle } from '@/utils/tools'
import { type NAV_ID_Type } from '@/config/constant'
import { useKeyboard } from '@/utils/hooks'
import { useSettingValue } from '@/store/setting/hook'

const ORB_SIZE = 66
const BAR_HEIGHT = 54
/** 唱片封面转一圈的时长（毫秒） */
const SPIN_DURATION = 12000

const TABS = [
  { id: 'nav_home', icon: 'home', label: 'tab_home' },
  { id: 'nav_search', icon: 'search-2', label: 'tab_search' },
  { id: 'nav_love', icon: 'album', label: 'tab_playlist' },
  { id: 'nav_download', icon: 'download-2', label: 'tab_download' },
] as const

const openPlayer = (skipAnimation = false) => {
  const componentId = commonState.componentIds.home
  if (!componentId) return
  navigations.pushPlayDetailScreen(componentId, skipAnimation, true)
}

/** 左侧圆形 Mini Player：显示封面，点击播放/暂停，上滑打开全屏播放器 */
const MiniPlayerOrb = () => {
  const tokens = useUiTokens()
  const t = useI18n()
  const musicInfo = usePlayerMusicInfo()
  const isPlay = useIsPlay()
  const openedRef = useRef(false)

  // 唱片封面旋转：进度 0~1 对应 0°~360°，动画走原生驱动
  const spin = useRef(new Animated.Value(0)).current
  const rotate = useMemo(() => spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  }), [spin])

  // 从当前角度继续转完这一圈，完成后从 0 无缝衔接下一圈
  const spinningRef = useRef(false)
  const startSpin = useCallback(() => {
    spin.stopAnimation((from) => {
      // 取角度是异步的，期间可能已经暂停
      if (!spinningRef.current) return
      const run = (progress: number) => {
        if (!spinningRef.current) return
        const anim = Animated.timing(spin, {
          toValue: 1,
          duration: Math.max(1, SPIN_DURATION * (1 - progress)),
          easing: Easing.linear,
          useNativeDriver: true,
        })
        anim.start(({ finished }) => {
          if (!finished) return
          spin.setValue(0)
          run(0)
        })
      }
      run(from)
    })
  }, [spin])

  // 切歌时重置角度，从唱片起始位置开始转
  const prevMusicIdRef = useRef(musicInfo.id)
  useEffect(() => {
    if (prevMusicIdRef.current === musicInfo.id) return
    prevMusicIdRef.current = musicInfo.id
    spin.stopAnimation()
    spin.setValue(0)
  }, [musicInfo.id, spin])

  // 播放时转动，暂停时停在当前角度，无歌曲时静止
  useEffect(() => {
    if (!musicInfo.id || !isPlay) {
      spinningRef.current = false
      return
    }
    spinningRef.current = true
    startSpin()
    return () => {
      spinningRef.current = false
      spin.stopAnimation()
    }
  }, [musicInfo.id, isPlay, startSpin, spin])

  const panResponder = useMemo(() => {
    const shouldStartSwipe = (_: unknown, gesture: { dy: number, dx: number }) => {
      return gesture.dy < -4 && Math.abs(gesture.dy) > Math.abs(gesture.dx) * 1.2
    }
    const tryOpen = (dy: number) => {
      if (openedRef.current) return
      if (dy > -20 || !musicInfo.id) return
      openedRef.current = true
      // 上滑直接打开，跳过共享元素动画，避免手势结束后再等待转场
      openPlayer(true)
    }

    return PanResponder.create({
      // 点击交给内部按钮；上滑在捕获阶段立即接管，避免被 Pressable 抢占导致迟滞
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
  }, [musicInfo.id])

  return (
    <View
      {...panResponder.panHandlers}
      style={[
        styles.orb,
        {
          backgroundColor: tokens.accentSoft,
          shadowColor: tokens.shadow,
        },
      ]}
    >
      {musicInfo.id
        ? (
            <Animated.View style={[styles.orbSpin, { transform: [{ rotate }] }]}>
              <Image url={musicInfo.pic ?? null} style={styles.orbPic} />
            </Animated.View>
          )
        : <Icon name="music_time" size={22} color={tokens.accentText} />}
      <Pressable
        style={styles.orbTapArea}
        onPress={() => { if (musicInfo.id) openPlayer() }}
        accessibilityLabel={t('player_now_playing')}
      />
      <View
        pointerEvents="box-none"
        style={[styles.orbOverlay, { backgroundColor: tokens.isDark ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.18)' }]}
      >
        <TouchableOpacity
          style={[styles.orbBtn, { backgroundColor: tokens.glassStrong }]}
          onPress={() => { if (musicInfo.id) togglePlay() }}
          activeOpacity={0.75}
          accessibilityLabel={isPlay ? t('pause') : t('play')}
        >
          <Icon
            name={isPlay ? 'pause' : 'play'}
            size={16}
            color={tokens.textPrimary}
          />
        </TouchableOpacity>
      </View>
    </View>
  )
}

const TabItem = memo(({ id, icon, label, active, dynamicBg }: {
  id: NAV_ID_Type
  icon: string
  label: 'tab_home' | 'tab_search' | 'tab_playlist' | 'tab_download'
  active: boolean
  dynamicBg: boolean
}) => {
  const tokens = useUiTokens()
  const t = useI18n()

  const activeBg = dynamicBg ? 'rgba(255,255,255,0.16)' : tokens.accentSoft
  const activeColor = dynamicBg ? '#FFFFFF' : tokens.accentText
  const inactiveColor = dynamicBg ? 'rgba(255,255,255,0.72)' : tokens.textSecondary

  return (
    <TouchableOpacity
      style={[styles.tabItem, active ? { backgroundColor: activeBg } : null]}
      activeOpacity={0.75}
      onPress={() => { if (!active) setNavActiveId(id) }}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={t(label)}
    >
      <Icon name={icon} size={20} color={active ? activeColor : inactiveColor} />
      <Text
        size={11}
        numberOfLines={1}
        color={active ? activeColor : inactiveColor}
        style={styles.tabLabel}
      >{t(label)}</Text>
    </TouchableOpacity>
  )
})

/** 右侧胶囊导航 */
const GlassTabBar = memo(() => {
  const tokens = useUiTokens()
  const activeId = useNavActiveId()
  const dynamicBg = !!useBgPic()

  return (
    <View
      style={[
        styles.tabBar,
        {
          backgroundColor: dynamicBg ? 'rgba(20,22,30,0.62)' : tokens.glassStrong,
          borderColor: dynamicBg ? 'rgba(255,255,255,0.16)' : tokens.glassBorder,
          shadowColor: dynamicBg ? 'rgba(0,0,0,0.5)' : tokens.shadow,
        },
      ]}
    >
      {TABS.map(item => (
        <TabItem
          key={item.id}
          id={item.id}
          icon={item.icon}
          label={item.label}
          active={activeId == item.id}
          dynamicBg={dynamicBg}
        />
      ))}
    </View>
  )
})

export const FLOATING_BAR_SPACE = ORB_SIZE + 16

/** 页面需要为悬浮底栏预留的总高度 */
export const useFloatingBarSpace = () => FLOATING_BAR_SPACE

/**
 * 全局悬浮底栏：左侧圆形 Mini Player + 右侧四项胶囊导航。
 * 悬浮于页面内容之上，页面底部需要预留 FLOATING_BAR_SPACE。
 */
export default memo(() => {
  const { keyboardShown } = useKeyboard()
  const autoHide = useSettingValue('common.autoHidePlayBar')

  if (autoHide && keyboardShown) return null

  return (
    <View style={styles.container} pointerEvents="box-none">
      <MiniPlayerOrb />
      <GlassTabBar />
    </View>
  )
})

const styles = createStyle({
  container: {
    position: 'absolute',
    left: 12,
    right: 28,
    bottom: 16,
    height: ORB_SIZE,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  orb: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    borderRadius: ORB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    elevation: 8,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
  orbSpin: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbPic: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    borderRadius: ORB_SIZE / 2,
  },
  orbTapArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  orbOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    flexGrow: 1,
    flexShrink: 1,
    height: BAR_HEIGHT,
    borderRadius: Radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 4,
    elevation: 8,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
  },
  tabItem: {
    minWidth: 48,
    height: BAR_HEIGHT - 8,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  tabLabel: {
    marginTop: 2,
  },
})
