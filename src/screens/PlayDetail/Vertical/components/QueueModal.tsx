import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { ScrollView, TouchableOpacity, View } from 'react-native'
import Popup, { type PopupType } from '@/components/common/Popup'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import Image from '@/components/common/Image'
import { useI18n } from '@/lang'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { createStyle } from '@/utils/tools'
import playerState from '@/store/player/state'
import { getList } from '@/core/player/playInfo'
import { playListById } from '@/core/player/player'
import { clearTempPlayeList, removeTempPlayList } from '@/core/player/tempPlayList'
import { clearPlayedList } from '@/core/player/playedList'

export interface QueueModalType {
  show: () => void
}

interface QueueItem {
  id: string
  name: string
  singer: string
  pic: string | null
  musicInfo: LX.Music.MusicInfo
}

const normalize = (item: LX.Music.MusicInfo | LX.Download.ListItem): QueueItem => {
  if ('metadata' in item) {
    return {
      id: item.id,
      name: item.metadata.musicInfo.name,
      singer: item.metadata.musicInfo.singer,
      pic: item.metadata.musicInfo.meta?.picUrl ?? null,
      musicInfo: item.metadata.musicInfo,
    }
  }
  return {
    id: item.id,
    name: item.name,
    singer: item.singer,
    pic: item.meta?.picUrl ?? null,
    musicInfo: item,
  }
}

/** 当前播放队列：数据直接来自原播放器状态，不维护第二份队列 */
export default forwardRef<QueueModalType>((props, ref) => {
  const t = useI18n()
  const tokens = useUiTokens()
  const [visible, setVisible] = useState(false)
  const popupRef = useRef<PopupType>(null)
  const [list, setList] = useState<QueueItem[]>([])
  const [tempList, setTempList] = useState<QueueItem[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [listId, setListId] = useState<string | null>(null)
  const [hasPlayed, setHasPlayed] = useState(false)

  useImperativeHandle(ref, () => ({
    show() {
      const currentListId = playerState.playInfo.playerListId
      setListId(currentListId)
      setList(currentListId ? getList(currentListId).map(normalize) : [])
      setTempList(playerState.tempPlayList.map(item => normalize(item.musicInfo)))
      const current = playerState.playMusicInfo.musicInfo
      setActiveId(current && 'id' in current ? current.id : null)
      setHasPlayed(playerState.playedList.length > 0)
      if (visible) popupRef.current?.setVisible(true)
      else {
        setVisible(true)
        requestAnimationFrame(() => { popupRef.current?.setVisible(true) })
      }
    },
  }))

  const handlePlay = (item: QueueItem) => {
    if (!listId) return
    void playListById(listId, item.musicInfo.id)
    popupRef.current?.setVisible(false)
  }

  return visible
    ? (
        <Popup ref={popupRef} title={`${t('player_queue')} (${list.length})`}>
          <ScrollView keyboardShouldPersistTaps="always">
            <View onStartShouldSetResponder={() => true} style={styles.content}>
              {list.length
                ? list.map((item, index) => {
                  const active = activeId == item.id
                  return (
                      <TouchableOpacity
                        key={`${item.id}_${index}`}
                        style={[styles.row, active ? { backgroundColor: tokens.accentSoft } : null]}
                        activeOpacity={0.75}
                        onPress={() => { handlePlay(item) }}
                      >
                        <Image url={item.pic} style={styles.pic} />
                        <View style={styles.info}>
                          <Text size={14} numberOfLines={1} color={active ? tokens.accentText : tokens.textPrimary}>{item.name}</Text>
                          <Text size={11} numberOfLines={1} color={tokens.textSecondary}>{item.singer || '未知歌手'}</Text>
                        </View>
                        {active ? <Icon name="volume-medium" size={15} color={tokens.accentText} /> : null}
                      </TouchableOpacity>
                  )
                })
                : <Text style={styles.empty} color={tokens.textSecondary}>{t('player_queue_empty')}</Text>}

              {tempList.length
                ? (
                    <View style={styles.tempSection}>
                      <View style={styles.tempHeader}>
                        <Text size={12} color={tokens.textSecondary}>{t('play_later')} ({tempList.length})</Text>
                        <TouchableOpacity onPress={() => { clearTempPlayeList(); setTempList([]) }}>
                          <Text size={12} color={tokens.accentText}>{t('clear')}</Text>
                        </TouchableOpacity>
                      </View>
                      {tempList.map((item, index) => (
                        <View key={`${item.id}_temp_${index}`} style={styles.tempRow}>
                          <View style={styles.tempInfo}>
                            <Text size={13} numberOfLines={1} color={tokens.textPrimary}>{item.name}</Text>
                            <Text size={11} color={tokens.textSecondary} numberOfLines={1}>{item.singer}</Text>
                          </View>
                          <TouchableOpacity
                            style={styles.tempRemove}
                            onPress={() => {
                              removeTempPlayList(index)
                              setTempList(items => items.filter((_, i) => i !== index))
                            }}
                          >
                            <Icon name="close" size={13} color={tokens.textMuted} />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )
                : null}

              {hasPlayed
                ? (
                    <TouchableOpacity
                      style={styles.clearPlayed}
                      onPress={() => { clearPlayedList(); setHasPlayed(false) }}
                    >
                      <Icon name="eraser" size={13} color={tokens.textSecondary} />
                      <Text size={12} color={tokens.textSecondary}>{t('player_clear_played')}</Text>
                    </TouchableOpacity>
                  )
                : null}
            </View>
          </ScrollView>
        </Popup>
      )
    : null
})

const styles = createStyle({
  content: {
    paddingHorizontal: 12,
    paddingBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: Radius.md,
    marginBottom: 2,
  },
  pic: {
    width: 42,
    height: 42,
    borderRadius: 10,
  },
  info: {
    flexGrow: 1,
    flexShrink: 1,
    paddingLeft: 10,
    paddingRight: 8,
  },
  empty: {
    textAlign: 'center',
    paddingVertical: 30,
  },
  tempSection: {
    marginTop: 12,
    borderTopWidth: 0.8,
    borderTopColor: 'rgba(128,128,128,0.25)',
    paddingTop: 10,
  },
  tempHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 6,
  },
  tempRow: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tempInfo: {
    flexGrow: 1,
    flexShrink: 1,
  },
  tempRemove: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearPlayed: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 14,
    marginTop: 8,
  },
})
