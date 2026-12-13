import { memo, useEffect, useRef, useState } from 'react'
import {
  ImageBackground,
  Pressable,
  View,
  type LayoutChangeEvent,
} from 'react-native'
import PagerView, {
  type PageScrollStateChangedNativeEvent,
  type PagerViewOnPageSelectedEvent,
} from 'react-native-pager-view'
import Image, { defaultHeaders } from '@/components/common/Image'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { useI18n } from '@/lang'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { createStyle } from '@/utils/tools'
import { type ListInfoItem } from '@/store/songlist/state'

const AUTO_PLAY_INTERVAL = 3000
const BANNER_HEIGHT = 158

interface Props {
  items: ListInfoItem[]
  /** 页面是否可见；不可见时暂停轮播 */
  active: boolean
  onPress: (item: ListInfoItem) => void
}

/** 首页最新歌单横幅：3 个随机歌单自动轮播，手动滑动时暂停 */
export default memo(({ items, active, onPress }: Props) => {
  const t = useI18n()
  const tokens = useUiTokens()
  const pagerRef = useRef<PagerView | null>(null)
  const [width, setWidth] = useState(0)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  // 数据刷新后回到第一张
  useEffect(() => {
    setIndex(0)
    pagerRef.current?.setPageWithoutAnimation(0)
  }, [items])

  useEffect(() => {
    if (!active || paused || items.length < 2 || width <= 0) return
    const timer = setInterval(() => {
      const next = (index + 1) % items.length
      pagerRef.current?.setPage(next)
      setIndex(next)
    }, AUTO_PLAY_INTERVAL)
    return () => { clearInterval(timer) }
  }, [active, paused, items.length, index, width])

  const handleLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    const nextWidth = Math.round(nativeEvent.layout.width)
    if (nextWidth != width) setWidth(nextWidth)
  }

  const onPageSelected = ({ nativeEvent }: PagerViewOnPageSelectedEvent) => {
    setIndex(nativeEvent.position)
  }

  const onPageScrollStateChanged = ({ nativeEvent }: PageScrollStateChangedNativeEvent) => {
    if (nativeEvent.pageScrollState == 'dragging') {
      setPaused(true)
    } else if (nativeEvent.pageScrollState == 'idle') {
      setPaused(false)
    }
  }

  return (
    <View
      style={[styles.banner, { borderColor: tokens.glassBorder, shadowColor: tokens.shadow }]}
      onLayout={handleLayout}
      onTouchStart={() => { global.app_event.homePagerScrollEnabled(false) }}
      onTouchEnd={() => { global.app_event.homePagerScrollEnabled(true) }}
      onTouchCancel={() => { global.app_event.homePagerScrollEnabled(true) }}
    >
      {width > 0
        ? (
            <PagerView
              ref={pagerRef}
              style={{ width, height: BANNER_HEIGHT }}
              initialPage={0}
              offscreenPageLimit={1}
              onPageSelected={onPageSelected}
              onPageScrollStateChanged={onPageScrollStateChanged}
            >
              {items.map(item => (
                <Pressable key={item.id} style={styles.page} onPress={() => { onPress(item) }}>
                  <ImageBackground
                    source={item.img ? { uri: item.img, headers: defaultHeaders } : undefined}
                    style={styles.bg}
                    resizeMode="cover"
                    blurRadius={16}
                  >
                    <View style={[styles.mask, { backgroundColor: tokens.isDark ? 'rgba(10,12,18,0.55)' : 'rgba(0,0,0,0.26)' }]} />
                    <View style={styles.content}>
                      <View style={[styles.coverWrap, { borderColor: tokens.glassBorder }]}>
                        <Image url={item.img} style={styles.cover} resizeMode="contain" />
                      </View>
                      <View style={styles.info}>
                        <Text size={10} color="rgba(255,255,255,0.75)" numberOfLines={1}>{item.author || 'LX Music'}</Text>
                        <Text size={18} color="#FFFFFF" numberOfLines={2} style={styles.title}>{item.name}</Text>
                        <View style={styles.meta}>
                          <Icon name="play" size={11} color="#FFFFFF" />
                          <Text size={11} color="rgba(255,255,255,0.85)" numberOfLines={1}>
                            {item.play_count
                              ? t('home_play_count', { count: item.play_count })
                              : t('home_featured_playlist')}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </ImageBackground>
                </Pressable>
              ))}
            </PagerView>
          )
        : null}
      {items.length > 1
        ? (
            <View pointerEvents="none" style={styles.dots}>
              {items.map((item, dotIndex) => (
                <View
                  key={`${item.id}_dot`}
                  style={[
                    styles.dot,
                    {
                      backgroundColor: dotIndex == index ? '#FFFFFF' : 'rgba(255,255,255,0.42)',
                      width: dotIndex == index ? 12 : 5,
                    },
                  ]}
                />
              ))}
            </View>
          )
        : null}
    </View>
  )
})

const styles = createStyle({
  banner: {
    width: '100%',
    height: BANNER_HEIGHT,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    borderWidth: 0.8,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 4,
  },
  page: {
    width: '100%',
    height: '100%',
  },
  bg: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
  },
  mask: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 14,
  },
  coverWrap: {
    width: 104,
    height: 104,
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  info: {
    flexGrow: 1,
    flexShrink: 1,
  },
  title: {
    fontWeight: '700',
    marginTop: 4,
    marginBottom: 8,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dots: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 7,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    height: 5,
    borderRadius: 3,
  },
})
