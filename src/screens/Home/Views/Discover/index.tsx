import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import StatusBar from '@/components/common/StatusBar'
import SectionHeader from '@/components/ui/SectionHeader'
import SongRow from '@/components/ui/SongRow'
import PlaylistCard from '@/components/ui/PlaylistCard'
import EmptyState from '@/components/ui/EmptyState'
import BannerCarousel from './BannerCarousel'
import { useStatusbarHeight, useNavActiveId } from '@/store/common/hook'
import { setNavActiveId } from '@/core/common'
import { openSettingsHome } from '@/screens/Home/Views/Setting/nav'
import { useI18n } from '@/lang'
import { useWindowSize } from '@/utils/hooks'
import { createStyle } from '@/utils/tools'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { getLeaderboardSetting, getSongListSetting } from '@/utils/data'
import { getList, getSortList } from '@/core/songlist'
import { getListDetail } from '@/core/leaderboard'
import { handlePlay as handleBoardPlay } from '@/screens/Home/Views/Leaderboard/listAction'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'
import { type ListInfoItem } from '@/store/songlist/state'
import ListMenu, { type ListMenuType, type Position } from '@/components/OnlineList/ListMenu'
import MusicAddModal, { type MusicAddModalType } from '@/components/MusicAddModal'
import {
  clearMusicUrl,
  handleDislikeMusic,
  handleDownload,
  handlePlayLater,
  handleShare,
  handleShowMusicSourceDetail,
} from '@/components/OnlineList/listAction'

const BANNER_MARGIN = 16
const GRID_GAP = 12
const BANNER_REFRESH_INTERVAL = 10 * 60 * 1000
const RECOMMEND_COUNT = 6
const BANNER_COUNT = 3

const pickRandom = (list: ListInfoItem[], count: number) => {
  const pool = [...list]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, count)
}

const chooseSort = (source: LX.OnlineSource, tid: 'new' | 'hot') => {
  const sorts = getSortList(source)
  if (!sorts?.length) return tid
  return (sorts.find(s => s.tid == tid) ?? sorts[0]).id
}

const openPlaylist = (item: ListInfoItem) => {
  const componentId = commonState.componentIds.home
  if (!componentId) return
  navigations.pushSonglistDetailScreen(componentId, item)
}

export default () => {
  const tokens = useUiTokens()
  const t = useI18n()
  const statusBarHeight = useStatusbarHeight()
  const navActiveId = useNavActiveId()
  const { width } = useWindowSize()

  const [recommended, setRecommended] = useState<ListInfoItem[]>([])
  const [banners, setBanners] = useState<ListInfoItem[]>([])
  const [hotSongs, setHotSongs] = useState<LX.Music.MusicInfoOnline[]>([])
  const [boardId, setBoardId] = useState('')
  const [loading, setLoading] = useState(true)
  const [songLoading, setSongLoading] = useState(true)
  const [playlistError, setPlaylistError] = useState(false)

  const menuRef = useRef<ListMenuType>(null)
  const addModalRef = useRef<MusicAddModalType>(null)
  const selectedIndexRef = useRef(0)
  const lastBannerRefreshRef = useRef(Date.now())
  const loadingRef = useRef(false)
  const bannerRefreshingRef = useRef(false)
  const hotListRef = useRef<ListInfoItem[]>([])

  const contentWidth = Math.max(width - BANNER_MARGIN * 2, 200)
  const cardWidth = Math.floor((contentWidth - GRID_GAP * 2) / 3)

  const loadPlaylists = useCallback(async(refresh = false) => {
    if (loadingRef.current) return
    loadingRef.current = true
    if (refresh) setLoading(true)
    setPlaylistError(false)
    try {
      const setting = await getSongListSetting()
      const source = setting.source
      const newSortId = chooseSort(source, 'new')
      const hotSortId = chooseSort(source, 'hot')
      // 酷我 SDK 的 getList 会取消上一个请求，必须顺序请求，不能并发
      const newInfo = await getList(source, '', newSortId, 1, refresh)
      const hotInfo = hotSortId == newSortId
        ? newInfo
        : await getList(source, '', hotSortId, 1, false)
      const validLatest = newInfo.list.filter(item => item.id && item.name)
      const validHot = hotInfo.list.filter(item => item.id && item.name)
      hotListRef.current = validHot
      setRecommended(pickRandom(validHot, RECOMMEND_COUNT))
      if (validLatest.length) {
        setBanners(pickRandom(validLatest, BANNER_COUNT))
        lastBannerRefreshRef.current = Date.now()
      } else {
        setBanners([])
      }
    } catch {
      setPlaylistError(true)
      lastBannerRefreshRef.current = Date.now()
    } finally {
      loadingRef.current = false
      setLoading(false)
    }
  }, [])

  /** 每 10 分钟刷新：横幅重新请求最新歌单，推荐歌单在最热歌单中重新随机取 6 个 */
  const refreshHomePlaylists = useCallback(async() => {
    if (loadingRef.current || bannerRefreshingRef.current) return
    bannerRefreshingRef.current = true
    try {
      const setting = await getSongListSetting()
      const source = setting.source
      const sortId = chooseSort(source, 'new')
      const info = await getList(source, '', sortId, 1, true)
      const valid = info.list.filter(item => item.id && item.name)
      if (valid.length) setBanners(pickRandom(valid, BANNER_COUNT))
      if (hotListRef.current.length) setRecommended(pickRandom(hotListRef.current, RECOMMEND_COUNT))
      lastBannerRefreshRef.current = Date.now()
    } catch {
      // 失败时保留上一组横幅，10 分钟后再次尝试
      if (hotListRef.current.length) setRecommended(pickRandom(hotListRef.current, RECOMMEND_COUNT))
      lastBannerRefreshRef.current = Date.now()
    } finally {
      bannerRefreshingRef.current = false
    }
  }, [])

  const loadHotSongs = useCallback(async() => {
    setSongLoading(true)
    try {
      const setting = await getLeaderboardSetting()
      const detail = await getListDetail(setting.boardId, 1)
      setBoardId(setting.boardId)
      setHotSongs(detail.list.slice(0, 5))
    } catch {
      setHotSongs([])
    } finally {
      setSongLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadPlaylists()
    void loadHotSongs()
  }, [loadPlaylists, loadHotSongs])

  // 横幅与推荐歌单每 10 分钟刷新一次；仅在首页可见时检查，切页/后台不消耗流量
  useEffect(() => {
    if (navActiveId != 'nav_home') return
    const check = () => {
      if (Date.now() - lastBannerRefreshRef.current < BANNER_REFRESH_INTERVAL) return
      void refreshHomePlaylists()
    }
    check()
    const timer = setInterval(check, 60 * 1000)
    return () => { clearInterval(timer) }
  }, [navActiveId, refreshHomePlaylists])

  const handlePlayAt = (index: number) => {
    if (!boardId || !hotSongs.length) return
    void handleBoardPlay(boardId, hotSongs, index)
  }

  const showMenu = (index: number, position: Position) => {
    const musicInfo = hotSongs[index]
    if (!musicInfo) return
    selectedIndexRef.current = index
    menuRef.current?.show({
      musicInfo,
      selectedList: [],
      index,
      single: true,
    }, position)
  }

  return (
    <View style={styles.container}>
      <StatusBar />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ height: statusBarHeight }} />
        <View style={styles.header}>
          <View style={styles.titleBtn}>
            <Text size={26} style={styles.title} color={tokens.textPrimary}>{t('home_title')}</Text>
            <View style={[styles.titleDot, { backgroundColor: tokens.accent }]} />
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

        {/* 随机最新歌单横幅（3 个自动轮播，10 分钟刷新一次） */}
        {loading
          ? null
          : banners.length
            ? (
                <BannerCarousel
                  items={banners}
                  active={navActiveId == 'nav_home'}
                  onPress={openPlaylist}
                />
              )
            : (
                <View style={[styles.bannerEmpty, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
                  <EmptyState icon="album" text={t('home_banner_empty')} compact />
                </View>
              )}

        {/* 推荐歌单 */}
        <SectionHeader
          title={t('home_recommend_playlists')}
          moreText={t('ui_more')}
          onMore={() => { setNavActiveId('nav_songlist') }}
        />
        {playlistError
          ? (
              <EmptyState
                icon="album"
                text={t('home_load_failed')}
                actionText={t('home_retry')}
                onAction={() => { void loadPlaylists(true) }}
                compact
              />
            )
          : recommended.length
            ? (
                <View style={styles.grid}>
                  {recommended.map((item, index) => (
                    <PlaylistCard
                      key={`${item.id}_${index}`}
                      width={cardWidth}
                      name={item.name}
                      pic={item.img}
                      subtitle={item.author}
                      onPress={() => { openPlaylist(item) }}
                    />
                  ))}
                </View>
              )
            : <EmptyState icon="album" text={loading ? t('home_loading') : t('home_banner_empty')} compact />}

        {/* 热门歌曲 */}
        <SectionHeader
          title={t('home_hot_songs')}
          moreText={t('ui_more')}
          onMore={() => { setNavActiveId('nav_top') }}
        />
        {songLoading
          ? <EmptyState icon="music_time" text={t('home_loading')} compact />
          : hotSongs.length
            ? hotSongs.map((musicInfo, index) => (
                <SongRow
                  key={`${musicInfo.source}_${musicInfo.id}_${index}`}
                  musicInfo={musicInfo}
                  onPress={() => { handlePlayAt(index) }}
                  onPlay={() => { handlePlayAt(index) }}
                  onMore={position => { showMenu(index, position) }}
                />
            ))
            : (
                <EmptyState
                  icon="music_time"
                  text={t('home_hot_empty')}
                  actionText={t('home_retry')}
                  onAction={() => { void loadHotSongs() }}
                  compact
                />
              )}
        <View style={{ height: 24 }} />
      </ScrollView>

      <ListMenu
        ref={menuRef}
        onPlay={() => { handlePlayAt(selectedIndexRef.current) }}
        onPlayLater={info => { handlePlayLater(info.musicInfo, info.selectedList, () => {}) }}
        onDownload={info => { void handleDownload(info.musicInfo) }}
        onAdd={info => {
          addModalRef.current?.show({
            musicInfo: info.musicInfo,
            isMove: false,
            listId: '',
          })
        }}
        onCopyName={info => { handleShare(info.musicInfo) }}
        onMusicSourceDetail={info => { void handleShowMusicSourceDetail(info.musicInfo) }}
        onRemoveCache={info => { void clearMusicUrl(info.musicInfo) }}
        onDislikeMusic={info => { void handleDislikeMusic(info.musicInfo) }}
      />
      <MusicAddModal ref={addModalRef} />
    </View>
  )
}

const styles = createStyle({
  container: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: BANNER_MARGIN,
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
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  title: {
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  titleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginBottom: 7,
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
  bannerEmpty: {
    width: '100%',
    height: 130,
    borderRadius: Radius.xl,
    borderWidth: 0.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_GAP,
  },
})
