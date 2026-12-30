import { useCallback, useEffect, useMemo, useRef, type ComponentRef } from 'react'
import { StyleSheet, View } from 'react-native'
import PagerView, { type PageScrollStateChangedNativeEvent, type PagerViewOnPageSelectedEvent } from 'react-native-pager-view'

import Search from '../Views/Search'
import SongList from '../Views/SongList'
import Leaderboard from '../Views/Leaderboard'
import Download from '../Views/Download'
import Setting from '../Views/Setting'
import Discover from '../Views/Discover'
import MyMusic from '../Views/MyMusic'
import commonState from '@/store/common/state'
import { useNavActiveId } from '@/store/common/hook'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import { setNavActiveId } from '@/core/common'
import { useBackHandler } from '@/utils/hooks/useBackHandler'
import { useHomeScreenTopRef } from '@/navigation'
import settingState from '@/store/setting/state'
import { type NAV_ID_Type } from '@/config/constant'

/** 只允许底部四个导航参与左右滑动 */
const PAGER_IDS = ['nav_home', 'nav_search', 'nav_love', 'nav_download'] as const
type PagerId = typeof PAGER_IDS[number]

const viewMap: Record<PagerId, number> = {
  nav_home: 0,
  nav_search: 1,
  nav_love: 2,
  nav_download: 3,
}

const indexMap = PAGER_IDS

const isPagerId = (id: NAV_ID_Type): id is PagerId => {
  return (PAGER_IDS as readonly string[]).includes(id)
}

const getInitialPage = () => {
  return isPagerId(commonState.navActiveId) ? viewMap[commonState.navActiveId] : 0
}

const Main = () => {
  const theme = useTheme()
  const activeId = useNavActiveId()
  const pagerViewRef = useRef<ComponentRef<typeof PagerView>>(null)
  const activeIndexRef = useRef(getInitialPage())
  const isHomeTopRef = useHomeScreenTopRef()

  const onPageSelected = useCallback(({ nativeEvent }: PagerViewOnPageSelectedEvent) => {
    activeIndexRef.current = nativeEvent.position
    const id = indexMap[nativeEvent.position]
    if (id && commonState.navActiveId != id) setNavActiveId(id)
  }, [])

  const onPageScrollStateChanged = useCallback(({ nativeEvent }: PageScrollStateChangedNativeEvent) => {
    const idle = nativeEvent.pageScrollState == 'idle'
    if (global.lx.homePagerIdle != idle) global.lx.homePagerIdle = idle
  }, [])

  // 从首页「更多」进入的歌单广场 / 排行榜为覆盖页，返回键回到首页而不是退出应用
  // 首页被歌单详情、播放页等原生页面覆盖时交给原生栈处理，避免吞掉上一级的返回
  useBackHandler(useCallback(() => {
    if (!isHomeTopRef.current) return false
    if (activeId == 'nav_songlist' || activeId == 'nav_top') {
      setNavActiveId('nav_home')
      return true
    }
    return false
  }, [activeId, isHomeTopRef]))

  useEffect(() => {
    const handleUpdate = (id: NAV_ID_Type) => {
      if (!isPagerId(id)) return
      const index = viewMap[id]
      if (activeIndexRef.current == index) return
      activeIndexRef.current = index
      pagerViewRef.current?.setPageWithoutAnimation(index)
    }
    const handleConfigUpdate = (keys: Array<keyof LX.AppSetting>, setting: Partial<LX.AppSetting>) => {
      if (!keys.includes('common.homePageScroll')) return
      pagerViewRef.current?.setScrollEnabled(setting['common.homePageScroll']!)
    }
    const handleScrollEnabled = (enabled: boolean) => {
      pagerViewRef.current?.setScrollEnabled(enabled && settingState.setting['common.homePageScroll'])
    }
    global.state_event.on('navActiveIdUpdated', handleUpdate)
    // 保持原设置行为：关闭首页横向滚动时禁用 PagerView 手势
    global.state_event.on('configUpdated', handleConfigUpdate)
    global.app_event.on('homePagerScrollEnabled', handleScrollEnabled)
    return () => {
      global.state_event.off('navActiveIdUpdated', handleUpdate)
      global.state_event.off('configUpdated', handleConfigUpdate)
      global.app_event.off('homePagerScrollEnabled', handleScrollEnabled)
    }
  }, [])

  const component = useMemo(() => (
    <PagerView
      ref={pagerViewRef}
      initialPage={activeIndexRef.current}
      offscreenPageLimit={1}
      onPageSelected={onPageSelected}
      onPageScrollStateChanged={onPageScrollStateChanged}
      scrollEnabled={settingState.setting['common.homePageScroll']}
      style={styles.pagerView}
    >
      <View collapsable={false} key="nav_home" style={styles.pageStyle}>
        <Discover />
      </View>
      <View collapsable={false} key="nav_search" style={styles.pageStyle}>
        <Search />
      </View>
      <View collapsable={false} key="nav_love" style={styles.pageStyle}>
        <MyMusic />
      </View>
      <View collapsable={false} key="nav_download" style={styles.pageStyle}>
        <Download />
      </View>
    </PagerView>
  ), [onPageScrollStateChanged, onPageSelected])

  return (
    <View style={styles.container}>
      {component}
      {/* 旧页面不再参与滑动，仅作为入口打开的独立页面覆盖显示 */}
      {activeId == 'nav_songlist'
        ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: theme['c-content-background'] }]}>
              <SongList />
            </View>
          )
        : null}
      {activeId == 'nav_top'
        ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: theme['c-content-background'] }]}>
              <Leaderboard />
            </View>
          )
        : null}
      {activeId == 'nav_setting'
        ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: theme['c-content-background'] }]}>
              <Setting />
            </View>
          )
        : null}
    </View>
  )
}

const styles = createStyle({
  container: {
    flex: 1,
  },
  pagerView: {
    flex: 1,
    overflow: 'hidden',
  },
  pageStyle: {
    // alignItems: 'center',
    // padding: 20,
  },
})

export default Main
