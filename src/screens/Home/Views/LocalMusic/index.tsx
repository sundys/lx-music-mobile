import { useCallback, useEffect, useRef, useState } from 'react'
import { FlatList, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import StatusBar from '@/components/common/StatusBar'
import SongRow from '@/components/ui/SongRow'
import EmptyState from '@/components/ui/EmptyState'
import ListImportExport, { type ListImportExportType } from '@/screens/Home/Views/Mylist/MyList/ListImportExport'
import { getListMusics, overwriteListMusics } from '@/core/list'
import { playList } from '@/core/player/player'
import listState from '@/store/list/state'
import { useMyList } from '@/store/list/hook'
import { useStatusbarHeight } from '@/store/common/hook'
import { useI18n } from '@/lang'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { createStyle } from '@/utils/tools'
import { LIST_IDS } from '@/config/constant'

interface Props {
  onBack: () => void
}

/** 本地音乐：聚合项目中已有的本地歌曲（source === 'local'），不新建数据源 */
export default ({ onBack }: Props) => {
  const t = useI18n()
  const tokens = useUiTokens()
  const statusBarHeight = useStatusbarHeight()
  const allLists = useMyList()
  const importRef = useRef<ListImportExportType>(null)
  const [songs, setSongs] = useState<LX.Music.MusicInfoLocal[]>([])
  const [loading, setLoading] = useState(true)

  const loadSongs = useCallback(async() => {
    setLoading(true)
    try {
      const map = new Map<string, LX.Music.MusicInfoLocal>()
      for (const list of allLists) {
        const musics = await getListMusics(list.id)
        for (const music of musics) {
          if (music.source != 'local') continue
          if (map.has(music.id)) continue
          map.set(music.id, music)
        }
      }
      setSongs(Array.from(map.values()))
    } finally {
      setLoading(false)
    }
  }, [allLists])

  useEffect(() => {
    void loadSongs()
    const handleUpdate = () => { void loadSongs() }
    global.app_event.on('myListMusicUpdate', handleUpdate)
    global.state_event.on('mylistUpdated', handleUpdate)
    return () => {
      global.app_event.off('myListMusicUpdate', handleUpdate)
      global.state_event.off('mylistUpdated', handleUpdate)
    }
  }, [loadSongs])

  const handlePlay = async(index: number) => {
    if (!songs.length) return
    await overwriteListMusics(LIST_IDS.TEMP, songs)
    void playList(LIST_IDS.TEMP, index)
  }

  const handleImport = () => {
    importRef.current?.selectFile(listState.defaultList, 0)
  }

  return (
    <View style={styles.container}>
      <StatusBar />
      <View style={{ height: statusBarHeight }} />
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={onBack} accessibilityLabel={t('ui_back')}>
          <Icon name="chevron-left" size={20} color={tokens.textPrimary} />
        </TouchableOpacity>
        <Text size={20} style={styles.title} color={tokens.textPrimary}>{t('my_local_music')}</Text>
        <TouchableOpacity
          style={[styles.importBtn, { backgroundColor: tokens.accentSoft }]}
          onPress={handleImport}
        >
          <Icon name="add_folder" size={14} color={tokens.accentText} />
          <Text size={12} color={tokens.accentText}>{t('local_music_import')}</Text>
        </TouchableOpacity>
      </View>

      {loading
        ? <EmptyState text={t('home_loading')} compact />
        : songs.length
          ? (
              <FlatList
                data={songs}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.list}
                renderItem={({ item, index }) => (
                  <SongRow
                    musicInfo={item}
                    onPress={() => { void handlePlay(index) }}
                    onPlay={() => { void handlePlay(index) }}
                  />
                )}
              />
            )
          : (
              <EmptyState
                icon="music_time"
                text={t('local_music_empty')}
                actionText={t('local_music_import')}
                onAction={handleImport}
              />
            )}

      <ListImportExport ref={importRef} />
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
  importBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.pill,
  },
  list: {
    paddingHorizontal: 8,
    paddingBottom: 120,
  },
})
