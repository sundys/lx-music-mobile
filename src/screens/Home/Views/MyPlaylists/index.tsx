import { useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import MosaicCover from '@/components/ui/MosaicCover'
import EmptyState from '@/components/ui/EmptyState'
import StatusBar from '@/components/common/StatusBar'
import ListNameEdit, { type ListNameEditType } from '@/screens/Home/Views/Mylist/MyList/ListNameEdit'
import { useMyList } from '@/store/list/hook'
import listState from '@/store/list/state'
import { getListMusics } from '@/core/list'
import { getListMusicSync } from '@/utils/listManage'
import { useStatusbarHeight } from '@/store/common/hook'
import { useI18n } from '@/lang'
import { useWindowSize } from '@/utils/hooks'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { createStyle } from '@/utils/tools'
import { LIST_IDS } from '@/config/constant'
import { useListCovers } from '@/screens/Home/components/useListCovers'

interface Props {
  onBack: () => void
  onOpenList: (id: string) => void
}

/** 独立「我的歌单」总览页：两列网格，封面由歌单内歌曲专辑封面动态组合 */
export default ({ onBack, onOpenList }: Props) => {
  const t = useI18n()
  const tokens = useUiTokens()
  const statusBarHeight = useStatusbarHeight()
  const { width } = useWindowSize()
  const allLists = useMyList()
  const listNameEditRef = useRef<ListNameEditType>(null)

  const lists = useMemo(() => allLists.filter(l => l.id != LIST_IDS.DEFAULT && l.id != LIST_IDS.LOVE), [allLists])
  const ids = useMemo(() => lists.map(l => l.id), [lists])
  const [tick, setTick] = useState(0)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const covers = useListCovers(lists, tick)

  useEffect(() => {
    let cancelled = false
    const syncCounts: Record<string, number> = {}
    for (const id of ids) {
      const musics = getListMusicSync(id)
      if (musics.length) syncCounts[id] = musics.length
    }
    if (Object.keys(syncCounts).length) setCounts(prev => ({ ...prev, ...syncCounts }))
    void Promise.all(ids.map(async id => {
      try {
        const musics = await getListMusics(id)
        return [id, musics.length] as const
      } catch {
        return [id, 0] as const
      }
    })).then(result => {
      if (cancelled) return
      const next: Record<string, number> = {}
      for (const [id, count] of result) next[id] = count
      setCounts(next)
    })
    return () => { cancelled = true }
  }, [ids, tick])

  useEffect(() => {
    const handleUpdate = () => { setTick(current => current + 1) }
    global.state_event.on('mylistUpdated', handleUpdate)
    global.app_event.on('myListMusicUpdate', handleUpdate)
    return () => {
      global.state_event.off('mylistUpdated', handleUpdate)
      global.app_event.off('myListMusicUpdate', handleUpdate)
    }
  }, [])

  const padding = 16
  const gap = 14
  const cardWidth = Math.max(120, Math.floor((width - padding * 2 - gap) / 2))

  return (
    <View style={styles.container}>
      <StatusBar />
      <View style={{ height: statusBarHeight }} />
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={onBack} accessibilityLabel={t('ui_back')}>
          <Icon name="chevron-left" size={20} color={tokens.textPrimary} />
        </TouchableOpacity>
        <Text size={20} style={styles.title} color={tokens.textPrimary} numberOfLines={1}>{t('my_playlists')}</Text>
        <TouchableOpacity
          style={[styles.newBtn, { backgroundColor: tokens.accentSoft }]}
          onPress={() => listNameEditRef.current?.showCreate(listState.userList.length)}
        >
          <Icon name="add_folder" size={14} color={tokens.accentText} />
          <Text size={12} color={tokens.accentText}>{t('my_new_playlist')}</Text>
        </TouchableOpacity>
      </View>

      {lists.length
        ? (
            <FlatList
              data={lists}
              keyExtractor={item => item.id}
              numColumns={2}
              columnWrapperStyle={styles.column}
              contentContainerStyle={styles.list}
              renderItem={({ item }) => {
                const pics = covers[item.id] ?? []
                return (
                  <TouchableOpacity
                    style={[styles.card, { width: cardWidth }]}
                    activeOpacity={0.82}
                    onPress={() => { onOpenList(item.id) }}
                  >
                    <MosaicCover pics={pics} size={cardWidth} />
                    <Text size={14} numberOfLines={1} color={tokens.textPrimary} style={styles.name}>{item.name}</Text>
                    <Text size={11} color={tokens.textSecondary} style={styles.desc}>
                      {counts[item.id] != null ? t('my_song_count', { num: counts[item.id] }) : '…'}
                    </Text>
                  </TouchableOpacity>
                )
              }}
            />
          )
        : <EmptyState icon="album" text={t('my_playlists_empty')} />}

      <ListNameEdit ref={listNameEditRef} />
    </View>
  )
}

const styles = createStyle({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flexGrow: 1,
    flexShrink: 1,
    fontWeight: '700',
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.pill,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  column: {
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  card: {
    flexGrow: 0,
  },
  name: {
    marginTop: 8,
    fontWeight: '600',
  },
  desc: {
    marginTop: 2,
  },
})
