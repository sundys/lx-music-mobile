import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react'
import { AppState, TouchableOpacity, View } from 'react-native'
import PagerView, { type PagerViewOnPageSelectedEvent } from 'react-native-pager-view'

import Header, { HEADER_HEIGHT } from './components/Header'
import Player from './Player'
import Pic from './Pic'
import Lyric from './Lyric'
import { screenkeepAwake, screenUnkeepAwake } from '@/utils/nativeModules/utils'
import commonState, { type InitState as CommonState } from '@/store/common/state'
import { createStyle } from '@/utils/tools'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { useLrcPlay } from '@/plugins/lyric'
import { useI18n } from '@/lang'
import { useStatusbarHeight } from '@/store/common/hook'
import { useWindowSize } from '@/utils/hooks'

const PAGE_COVER = 0
const PAGE_LYRIC = 1

const LyricPage = ({ activeIndex }: { activeIndex: number }) => {
  const initedRef = useRef(false)
  const lyric = useMemo(() => <Lyric />, [])
  switch (activeIndex) {
    case PAGE_LYRIC:
      if (!initedRef.current) initedRef.current = true
      return lyric
    default:
      return initedRef.current ? lyric : null
  }
}

/** 封面页：封面 + 当前歌词预览，点击歌词进入歌词模式 */
const CoverPage = ({ componentId, onShowLyric }: { componentId: string, onShowLyric: () => void }) => {
  const t = useI18n()
  const tokens = useUiTokens()
  const { text } = useLrcPlay()
  return (
    <View style={styles.coverPage}>
      <Pic componentId={componentId} />
      <TouchableOpacity
        style={[styles.lyricPreview, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
        activeOpacity={0.75}
        onPress={onShowLyric}
      >
        <Icon name="lyric-on" size={13} color={tokens.accentText} />
        <Text size={12} numberOfLines={1} color={tokens.textSecondary} style={styles.lyricPreviewText}>
          {text || t('player_no_lyric')}
        </Text>
        <Icon name="chevron-right" size={11} color={tokens.textMuted} />
      </TouchableOpacity>
    </View>
  )
}

export default memo(({ componentId }: { componentId: string }) => {
  const t = useI18n()
  const tokens = useUiTokens()
  const statusBarHeight = useStatusbarHeight()
  const { width, height } = useWindowSize()
  const [pageIndex, setPageIndex] = useState(PAGE_COVER)
  const pagerRef = useRef<ComponentRef<typeof PagerView>>(null)
  const showLyricRef = useRef(false)

  const availableHeight = Math.max(height - statusBarHeight - HEADER_HEIGHT, 320)
  const coverSize = Math.min(width * 0.72, availableHeight * 0.42)
  const pagerHeight = coverSize + 46

  const goPage = useCallback((index: number) => {
    pagerRef.current?.setPage(index)
  }, [])

  const onPageSelected = ({ nativeEvent }: PagerViewOnPageSelectedEvent) => {
    setPageIndex(nativeEvent.position)
    showLyricRef.current = nativeEvent.position == PAGE_LYRIC
    if (showLyricRef.current) {
      screenkeepAwake()
    } else {
      screenUnkeepAwake()
    }
  }

  useEffect(() => {
    const appstateListener = AppState.addEventListener('change', (state) => {
      switch (state) {
        case 'active':
          if (showLyricRef.current && !commonState.componentIds.comment) screenkeepAwake()
          break
        case 'background':
          screenUnkeepAwake()
          break
      }
    })

    const handleComponentIdsChange = (ids: CommonState['componentIds']) => {
      if (ids.comment) screenUnkeepAwake()
      else if (AppState.currentState == 'active') screenkeepAwake()
    }

    global.state_event.on('componentIdsUpdated', handleComponentIdsChange)

    return () => {
      global.state_event.off('componentIdsUpdated', handleComponentIdsChange)
      appstateListener.remove()
      screenUnkeepAwake()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <Header />
      <View style={styles.container}>
        <PagerView
          ref={pagerRef}
          onPageSelected={onPageSelected}
          initialPage={PAGE_COVER}
          style={[styles.pagerView, { height: pagerHeight }]}
        >
          <View collapsable={false} key="cover">
            <CoverPage componentId={componentId} onShowLyric={() => { goPage(PAGE_LYRIC) }} />
          </View>
          <View collapsable={false} key="lyric">
            <View style={styles.lyricPage}>
              <LyricPage activeIndex={pageIndex} />
              <TouchableOpacity
                style={[styles.backCoverBtn, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
                onPress={() => { goPage(PAGE_COVER) }}
                activeOpacity={0.75}
              >
                <Icon name="album" size={12} color={tokens.accentText} />
                <Text size={11} color={tokens.accentText}>{t('player_back_to_cover')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </PagerView>
        <Player pageIndex={pageIndex} onShowCover={() => { goPage(PAGE_COVER) }} onShowLyric={() => { goPage(PAGE_LYRIC) }} />
      </View>
    </>
  )
})

const styles = createStyle({
  container: {
    flex: 1,
    flexDirection: 'column',
  },
  pagerView: {
    flexGrow: 0,
    flexShrink: 0,
  },
  coverPage: {
    flex: 1,
  },
  lyricPreview: {
    position: 'absolute',
    left: 32,
    right: 32,
    bottom: 2,
    height: 30,
    borderRadius: Radius.pill,
    borderWidth: 0.8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lyricPreviewText: {
    flexGrow: 1,
    flexShrink: 1,
    textAlign: 'center',
  },
  lyricPage: {
    flex: 1,
  },
  backCoverBtn: {
    position: 'absolute',
    top: 6,
    right: 16,
    height: 30,
    borderRadius: Radius.pill,
    borderWidth: 0.8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
})
