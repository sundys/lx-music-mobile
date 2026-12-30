import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ScrollView, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import StatusBar from '@/components/common/StatusBar'
import SectionHeader from '@/components/ui/SectionHeader'
import SongRow from '@/components/ui/SongRow'
import EmptyState from '@/components/ui/EmptyState'
import MosaicCover from '@/components/ui/MosaicCover'
import SongMenu, { type SongMenuType } from '@/components/ui/SongMenu'
import Mylist from '@/screens/Home/Views/Mylist'
import MyPlaylists from '@/screens/Home/Views/MyPlaylists'
import LocalMusic from '@/screens/Home/Views/LocalMusic'
import ListNameEdit, { type ListNameEditType } from '@/screens/Home/Views/Mylist/MyList/ListNameEdit'
import { useMyList } from '@/store/list/hook'
import listState from '@/store/list/state'
import { getListMusics, setActiveList } from '@/core/list'
import { getListMusicSync } from '@/utils/listManage'
import { playList } from '@/core/player/player'
import { useStatusbarHeight } from '@/store/common/hook'
import { setNavActiveId } from '@/core/common'
import { openSettingsHome } from '@/screens/Home/Views/Setting/nav'
import { useI18n } from '@/lang'
import { useWindowSize } from '@/utils/hooks'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { createStyle } from '@/utils/tools'
import { LIST_IDS } from '@/config/constant'
import { type Position } from '@/components/OnlineList/ListMenu'
import { useListCovers } from '@/screens/Home/components/useListCovers'
import { useBackHandler } from '@/utils/hooks/useBackHandler'
import { useHomeScreenTopRef } from '@/navigation'

type DetailType = null | 'mylist' | 'local' | 'playlists'

const TILE_GAP = 12
const CARD_GAP = 12

const Tile = ({ icon, title, count, color, onPress }: {
  icon: string
  title: string
  count: string
  color: string
  onPress: () => void
}) => {
  const tokens = useUiTokens()
  return (
    <TouchableOpacity
      style={[styles.tile, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
      activeOpacity={0.8}
      onPress={onPress}
    >
      <View style={[styles.tileIcon, { backgroundColor: tokens.accentSoft }]}>
        <Icon name={icon} size={20} color={color} />
      </View>
      <View style={styles.tileInfo}>
        <Text size={14} numberOfLines={1} color={tokens.textPrimary} style={styles.tileTitle}>{title}</Text>
        <Text size={12} color={tokens.textSecondary} numberOfLines={1}>{count}</Text>
      </View>
    </TouchableOpacity>
  )
}

export default () => {
  const t = useI18n()
  const tokens = useUiTokens()
  const statusBarHeight = useStatusbarHeight()
  const { width } = useWindowSize()
  const allLists = useMyList()
  const listNameEditRef = useRef<ListNameEditType>(null)
  const songMenuRef = useRef<SongMenuType>(null)
  const isHomeTopRef = useHomeScreenTopRef()

  const [detail, setDetail] = useState<DetailType>(null)
  const [detailBackTo, setDetailBackTo] = useState<DetailType>(null)
  const [activeTitle, setActiveTitle] = useState('')
  const [counts, setCounts] = useState({ love: 0, recent: 0, local: 0 })
  const [countsLoaded, setCountsLoaded] = useState(false)
  const [recentSongs, setRecentSongs] = useState<LX.Music.MusicInfo[]>([])
  const [favCounts, setFavCounts] = useState<Record<string, number>>({})
  const [tick, setTick] = useState(0)
  const jumpHandledRef = useRef(false)

  const userLists = useMemo(() => allLists.filter(l => l.id != LIST_IDS.DEFAULT && l.id != LIST_IDS.LOVE), [allLists])
  const favLists = useMemo(() => userLists.slice(0, 2), [userLists])
  const favIds = useMemo(() => favLists.map(l => l.id), [favLists])
  const covers = useListCovers(favLists, tick)

  useEffect(() => {
    let cancelled = false
    const syncCounts: Record<string, number> = {}
    for (const id of favIds) {
      const musics = getListMusicSync(id)
      if (musics.length) syncCounts[id] = musics.length
    }
    if (Object.keys(syncCounts).length) setFavCounts(prev => ({ ...prev, ...syncCounts }))
    void Promise.all(favIds.map(async(id) => {
      const musics = await getListMusics(id).catch(() => [])
      return [id, musics.length] as const
    })).then(result => {
      if (cancelled) return
      const next: Record<string, number> = {}
      for (const [id, count] of result) next[id] = count
      setFavCounts(next)
    })
    return () => { cancelled = true }
  }, [favIds, tick])

  const contentWidth = Math.max(width - 32, 240)
  const cardWidth = Math.max(90, Math.floor((contentWidth - CARD_GAP * 2) / 3))

  const loadCounts = useCallback(async() => {
    const [love, recent] = await Promise.all([
      getListMusics(LIST_IDS.LOVE).catch(() => []),
      getListMusics(LIST_IDS.DEFAULT).catch(() => []),
    ])
    let local = 0
    const localIds = new Set<string>()
    for (const list of allLists) {
      const musics = await getListMusics(list.id).catch(() => [])
      for (const music of musics) {
        if (music.source != 'local') continue
        if (localIds.has(music.id)) continue
        localIds.add(music.id)
        local++
      }
    }
    setCounts({ love: love.length, recent: recent.length, local })
    setCountsLoaded(true)
    setRecentSongs(recent.slice(0, 5))
  }, [allLists])

  useEffect(() => {
    void loadCounts()
    const handleUpdate = () => {
      setTick(current => current + 1)
      void loadCounts()
    }
    global.state_event.on('mylistUpdated', handleUpdate)
    global.app_event.on('myListMusicUpdate', handleUpdate)
    return () => {
      global.state_event.off('mylistUpdated', handleUpdate)
      global.app_event.off('myListMusicUpdate', handleUpdate)
    }
  }, [loadCounts])

  const countText = (num: number) => countsLoaded ? t('my_song_count', { num }) : '…'

  const openListDetail = (id: string, title: string, backTo: DetailType = null) => {
    setActiveList(id)
    setActiveTitle(title)
    setDetailBackTo(backTo)
    setDetail('mylist')
  }

  const closeDetail = useCallback(() => {
    if (detail == 'mylist' && detailBackTo) {
      setDetail(detailBackTo)
      setDetailBackTo(null)
    } else {
      setDetail(null)
    }
  }, [detail, detailBackTo])

  useBackHandler(useCallback(() => {
    // 首页被原生页面覆盖时，返回键交给原生栈处理
    if (!isHomeTopRef.current) return false
    if (!detail) return false
    closeDetail()
    return true
  }, [detail, closeDetail, isHomeTopRef]))

  // 兼容原「跳转到播放歌曲位置」入口：先打开当前列表，再转发一次事件给列表组件
  useEffect(() => {
    const handleJump = () => {
      if (jumpHandledRef.current) return
      jumpHandledRef.current = true
      const listId = listState.activeListId || LIST_IDS.DEFAULT
      const info = allLists.find(l => l.id == listId)
      openListDetail(listId, info?.name ?? t('my_recent_play'))
      setTimeout(() => {
        global.app_event.jumpListPosition()
        jumpHandledRef.current = false
      }, 400)
    }
    global.app_event.on('jumpListPosition', handleJump)
    return () => {
      global.app_event.off('jumpListPosition', handleJump)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allLists])

  const handlePlayRecent = (index: number) => {
    void playList(LIST_IDS.DEFAULT, index)
  }

  const showRecentMenu = (index: number, position: Position) => {
    const musicInfo = recentSongs[index]
    if (!musicInfo) return
    songMenuRef.current?.show({
      musicInfo,
      listId: LIST_IDS.DEFAULT,
      index,
    }, position)
  }

  if (detail == 'playlists') {
    return (
      <MyPlaylists
        onBack={() => { setDetail(null) }}
        onOpenList={(id) => {
          const info = listState.userList.find(l => l.id == id)
          openListDetail(id, info?.name ?? t('my_playlists'), 'playlists')
        }}
      />
    )
  }
  if (detail == 'local') {
    return <LocalMusic onBack={() => { setDetail(null) }} />
  }
  if (detail == 'mylist') {
    return (
      <View style={styles.detailContainer}>
        <StatusBar />
        <View style={{ height: statusBarHeight }} />
        <View style={styles.detailHeader}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => { closeDetail() }}
            accessibilityLabel={t('ui_back')}
          >
            <Icon name="chevron-left" size={20} color={tokens.textPrimary} />
          </TouchableOpacity>
          <Text size={18} numberOfLines={1} style={styles.detailTitle} color={tokens.textPrimary}>{activeTitle}</Text>
          <View style={styles.iconBtn} />
        </View>
        <Mylist />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <StatusBar />
      <View style={{ height: statusBarHeight }} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.titleBtn}>
            <Text size={26} style={styles.title} color={tokens.textPrimary}>{t('my_music_title')}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.settingBtn, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
              onPress={() => { setNavActiveId('nav_search') }}
              accessibilityLabel={t('nav_search')}
            >
              <Icon name="search-2" size={18} color={tokens.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.settingBtn, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
              onPress={() => { openSettingsHome() }}
              accessibilityLabel={t('nav_setting')}
            >
              <Icon name="setting" size={18} color={tokens.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* 四个快捷功能方块 */}
        <View style={styles.tiles}>
          <Tile
            icon="love"
            title={t('my_liked')}
            count={countText(counts.love)}
            color={tokens.danger}
            onPress={() => { openListDetail(LIST_IDS.LOVE, t('my_liked')) }}
          />
          <Tile
            icon="music_time"
            title={t('my_recent_play')}
            count={countText(counts.recent)}
            color={tokens.accent}
            onPress={() => { openListDetail(LIST_IDS.DEFAULT, t('my_recent_play')) }}
          />
          <Tile
            icon="sd-card"
            title={t('my_local_music')}
            count={countText(counts.local)}
            color={tokens.accent}
            onPress={() => { setDetail('local') }}
          />
          <Tile
            icon="album"
            title={t('my_playlists')}
            count={countsLoaded ? t('my_playlist_count', { num: userLists.length }) : '…'}
            color={tokens.accent}
            onPress={() => { setDetail('playlists') }}
          />
        </View>

        {/* 收藏的歌单 */}
        <SectionHeader
          title={t('my_fav_playlists')}
          moreText={t('ui_more')}
          onMore={() => { setDetail('playlists') }}
        />
        <View style={styles.cardRow}>
          {userLists.slice(0, 2).map(list => (
            <TouchableOpacity
              key={list.id}
              style={[styles.favCard, { width: cardWidth }]}
              activeOpacity={0.82}
              onPress={() => { openListDetail(list.id, list.name) }}
            >
              <MosaicCover pics={covers[list.id] ?? []} size={cardWidth} />
              <Text size={13} numberOfLines={1} ellipsizeMode="tail" color={tokens.textPrimary} style={styles.favName}>{list.name}</Text>
              <Text size={10} numberOfLines={1} color={tokens.textSecondary}>
                {favCounts[list.id] != null ? t('my_song_count', { num: favCounts[list.id] }) : '…'}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={[styles.favCard, { width: cardWidth }]}
            activeOpacity={0.82}
            onPress={() => listNameEditRef.current?.showCreate(listState.userList.length)}
          >
            <View style={[styles.newCard, { width: cardWidth, height: cardWidth, borderColor: tokens.border, backgroundColor: tokens.surface }]}>
              <View style={[styles.newCardIcon, { backgroundColor: tokens.accentSoft }]}>
                <Icon name="add_folder" size={22} color={tokens.accentText} />
              </View>
            </View>
            <Text size={13} numberOfLines={1} color={tokens.textSecondary} style={styles.favName}>{t('my_new_playlist')}</Text>
          </TouchableOpacity>
        </View>

        {/* 最近播放 */}
        <SectionHeader
          title={t('my_recent_play')}
          moreText={t('ui_more')}
          onMore={() => { openListDetail(LIST_IDS.DEFAULT, t('my_recent_play')) }}
        />
        {recentSongs.length
          ? recentSongs.map((musicInfo, index) => (
              <SongRow
                key={`${musicInfo.id}_${index}`}
                musicInfo={musicInfo}
                onPress={() => { handlePlayRecent(index) }}
                onPlay={() => { handlePlayRecent(index) }}
                onMore={position => { showRecentMenu(index, position) }}
              />
          ))
          : <EmptyState text={countsLoaded ? t('my_recent_empty') : t('home_loading')} compact />}

        <View style={{ height: 16 }} />
      </ScrollView>

      <ListNameEdit ref={listNameEditRef} />
      <SongMenu ref={songMenuRef} />
    </View>
  )
}

const styles = createStyle({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 16,
  },
  titleBtn: {
    flexGrow: 1,
    flexShrink: 1,
  },
  title: {
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  settingBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 0.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: TILE_GAP,
  },
  tile: {
    width: '48%',
    borderRadius: Radius.lg,
    borderWidth: 0.8,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tileIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileInfo: {
    flexGrow: 1,
    flexShrink: 1,
  },
  tileTitle: {
    fontWeight: '600',
  },
  cardRow: {
    flexDirection: 'row',
    gap: CARD_GAP,
  },
  favCard: {
    flexGrow: 0,
    flexShrink: 0,
  },
  favName: {
    width: '100%',
    marginTop: 8,
  },
  newCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newCardIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailContainer: {
    flex: 1,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 4,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailTitle: {
    flexGrow: 1,
    flexShrink: 1,
    textAlign: 'center',
    fontWeight: '600',
  },
})
