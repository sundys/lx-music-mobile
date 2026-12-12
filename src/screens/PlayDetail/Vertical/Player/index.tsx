import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { TouchableOpacity, View } from 'react-native'

import Progress from '@/components/player/Progress'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import Slider from '@/components/common/Slider'
import { usePlayMusicInfo, usePlayerMusicInfo, useIsPlay, useProgress } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import { useBufferProgress, setVolume } from '@/plugins/player'
import { updateSetting } from '@/core/common'
import {
  collectMusic,
  playNext,
  playPrev,
  setMusicUrl,
  togglePlay,
  uncollectMusic,
} from '@/core/player/player'
import { getListMusics } from '@/core/list'
import { LIST_IDS, NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { downloadMusicToLocal, isMusicDownloading } from '@/core/music/downloader'
import { TRY_QUALITYS_LIST } from '@/core/music/utils'
import listState from '@/store/list/state'
import { useI18n } from '@/lang'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { createStyle, toast } from '@/utils/tools'
import { formatPlayTime2 } from '@/utils'
import QualityPopup, { type QualityPopupType } from '../components/QualityPopup'

const DEFAULT_QUALITY_ORDER: LX.Quality[] = [...TRY_QUALITYS_LIST, '128k'].reverse() as LX.Quality[]
const LOOP_MODES = ['listLoop', 'singleLoop', 'list'] as const

const getFullMusicInfo = (music: LX.Player.PlayMusic | null): LX.Music.MusicInfo | null => {
  if (!music) return null
  return 'metadata' in music ? music.metadata.musicInfo : music
}

const SongMeta = () => {
  const t = useI18n()
  const tokens = useUiTokens()
  const qualityRef = useRef<QualityPopupType>(null)
  const playMusicInfo = usePlayMusicInfo()
  const displayInfo = usePlayerMusicInfo()
  const playQuality = useSettingValue('player.playQuality')
  const [isLove, setLove] = useState(false)
  const [categoryName, setCategoryName] = useState('')

  const fullInfo = getFullMusicInfo(playMusicInfo.musicInfo)
  const onlineInfo = useMemo(() => {
    if (!fullInfo || fullInfo.source == 'local') return null
    return fullInfo
  }, [fullInfo])

  const qualityOptions = useMemo(() => {
    if (onlineInfo) {
      const available = Object.keys(onlineInfo.meta?._qualitys ?? {}) as LX.Quality[]
      const ordered = DEFAULT_QUALITY_ORDER.filter(q => available.includes(q))
      if (ordered.length) return ordered
    }
    return DEFAULT_QUALITY_ORDER
  }, [onlineInfo])

  useEffect(() => {
    if (!fullInfo?.id) {
      setLove(false)
      setCategoryName('')
      return
    }
    let cancelled = false
    const load = async() => {
      const [loveList, ...userLists] = await Promise.all([
        getListMusics(LIST_IDS.LOVE).catch(() => []),
        ...listState.userList.map(async list => getListMusics(list.id).catch(() => [])),
      ])
      if (cancelled) return
      setLove(loveList.some(m => m.id == fullInfo.id))
      const names: string[] = []
      userLists.forEach((musics, index) => {
        if (musics.some(m => m.id == fullInfo.id)) {
          const list = listState.userList[index]
          if (list) names.push(list.name)
        }
      })
      setCategoryName(names.slice(0, 2).join(' · '))
    }
    void load()
    const handleUpdate = () => { void load() }
    global.state_event.on('mylistUpdated', handleUpdate)
    global.app_event.on('myListMusicUpdate', handleUpdate)
    return () => {
      cancelled = true
      global.state_event.off('mylistUpdated', handleUpdate)
      global.app_event.off('myListMusicUpdate', handleUpdate)
    }
  }, [fullInfo?.id])

  const handleToggleLove = () => {
    if (!fullInfo) return
    if (isLove) uncollectMusic()
    else collectMusic()
    setLove(!isLove)
  }

  const handleQualityPress = () => {
    if (!fullInfo) return
    qualityRef.current?.show(qualityOptions, playQuality, (quality) => {
      updateSetting({ 'player.playQuality': quality })
      if (fullInfo.source != 'local') setMusicUrl(fullInfo, true)
    }, t('player_select_quality'))
  }

  const categoryText = isLove
    ? categoryName ? `${t('player_my_favorite')} · ${categoryName}` : t('player_my_favorite')
    : categoryName || t('player_uncollected')

  return (
    <View style={styles.metaRow}>
      <View style={styles.metaInfo}>
        <Text size={19} numberOfLines={1} color={tokens.textPrimary} style={styles.metaName}>
          {displayInfo.name || t('player_unknown_song')}
        </Text>
        <Text size={12} numberOfLines={1} color={tokens.textSecondary} style={styles.metaSinger}>
          {displayInfo.singer || '-'}
        </Text>
        <View style={styles.metaBottom}>
          <TouchableOpacity
            style={[styles.qualityPill, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
            onPress={handleQualityPress}
            activeOpacity={0.7}
          >
            <Icon name="playback-rate" size={11} color={tokens.accentText} />
            <Text size={11} color={tokens.accentText}>{displayInfo.quality ?? '128k'}</Text>
          </TouchableOpacity>
          <Text size={11} numberOfLines={1} color={tokens.textMuted} style={styles.categoryText}>{categoryText}</Text>
        </View>
      </View>
      <TouchableOpacity
        style={[styles.heartBtn, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
        onPress={handleToggleLove}
        accessibilityLabel={isLove ? t('player_collected') : t('player_uncollected')}
      >
        <Icon name="love" size={19} color={isLove ? tokens.danger : tokens.textSecondary} />
      </TouchableOpacity>
      <QualityPopup ref={qualityRef} />
    </View>
  )
}

const ControlBtn = ({ icon, active, large, onPress, label }: {
  icon: string
  active?: boolean
  large?: boolean
  onPress: () => void
  label: string
}) => {
  const tokens = useUiTokens()
  const size = large ? 52 : 38
  return (
    <TouchableOpacity
      style={[
        styles.controlBtn,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: large ? tokens.accentSoft : tokens.surface,
          borderColor: active ? tokens.accent : tokens.border,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityLabel={label}
    >
      <Icon
        name={icon}
        size={large ? 23 : 17}
        color={large ? tokens.accentText : active ? tokens.accentText : tokens.textPrimary}
      />
    </TouchableOpacity>
  )
}

const Controls = () => {
  const t = useI18n()
  const isPlay = useIsPlay()
  const mode = useSettingValue('player.togglePlayMethod')
  const isRandom = mode == 'random'

  const toggleRandom = () => {
    updateSetting({ 'player.togglePlayMethod': isRandom ? 'listLoop' : 'random' })
  }
  const toggleLoop = () => {
    if (isRandom) {
      updateSetting({ 'player.togglePlayMethod': 'listLoop' })
      return
    }
    const index = LOOP_MODES.indexOf(mode as typeof LOOP_MODES[number])
    const next = LOOP_MODES[(index + 1) % LOOP_MODES.length]
    updateSetting({ 'player.togglePlayMethod': next })
  }

  const loopIcon = isRandom
    ? 'list-order'
    : mode == 'singleLoop' ? 'single-loop' : mode == 'list' ? 'list-order' : 'list-loop'
  const loopActive = !isRandom && (mode == 'singleLoop' || mode == 'list' || mode == 'listLoop')

  return (
    <View style={styles.controls}>
      <ControlBtn icon="list-random" active={isRandom} onPress={toggleRandom} label={t('play_list_random')} />
      <ControlBtn icon="prevMusic" onPress={() => { void playPrev() }} label={t('play_prev')} />
      <ControlBtn icon={isPlay ? 'pause' : 'play'} large onPress={togglePlay} label={isPlay ? t('pause') : t('play')} />
      <ControlBtn icon="nextMusic" onPress={() => { void playNext() }} label={t('play_next')} />
      <ControlBtn icon={loopIcon} active={loopActive} onPress={toggleLoop} label={t('play_list_loop')} />
    </View>
  )
}

const FunctionBar = ({ pageIndex, onShowCover, onShowLyric }: {
  pageIndex: number
  onShowCover: () => void
  onShowLyric: () => void
}) => {
  const t = useI18n()
  const tokens = useUiTokens()
  const volume = useSettingValue('player.volume')
  const [volumeShown, setVolumeShown] = useState(false)
  const [sliderValue, setSliderValue] = useState(Math.round(volume * 100))

  useEffect(() => {
    setSliderValue(Math.round(volume * 100))
  }, [volume])

  const isLyric = pageIndex == 1
  const playMusicInfo = usePlayMusicInfo()
  const fullInfo = getFullMusicInfo(playMusicInfo.musicInfo)
  const onlineInfo = fullInfo && fullInfo.source != 'local' ? fullInfo : null
  const downloadQuality = useSettingValue('download.quality')
  const [menuVisible, setMenuVisible] = useState(false)
  const [menus, setMenus] = useState<LX.Quality[]>([])

  const handleDownload = () => {
    if (!onlineInfo) return
    if (isMusicDownloading(onlineInfo)) {
      toast(t('player_download_exists'))
      return
    }
    const available = Object.keys(onlineInfo.meta?._qualitys ?? {}) as LX.Quality[]
    const options = available.length
      ? DEFAULT_QUALITY_ORDER.filter(q => available.includes(q))
      : DEFAULT_QUALITY_ORDER
    setMenus(options)
    setMenuVisible(!menuVisible)
  }

  const handleSelectQuality = (quality: LX.Quality) => {
    if (!onlineInfo) return
    setMenuVisible(false)
    void downloadMusicToLocal(onlineInfo, quality).then(() => {
      toast(t('player_download_added'))
    }).catch(() => {})
  }

  return (
    <View style={styles.functionContainer}>
      {volumeShown
        ? (
            <View style={[styles.volumePanel, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
              <Icon name="volume-low" size={14} color={tokens.textSecondary} />
              <Slider
                minimumValue={0}
                maximumValue={100}
                step={1}
                value={sliderValue}
                onValueChange={(value) => {
                  setSliderValue(value)
                  void setVolume(value / 100)
                }}
                onSlidingComplete={(value) => {
                  updateSetting({ 'player.volume': value / 100 })
                }}
              />
              <Text size={11} color={tokens.textSecondary} style={styles.volumeValue}>{sliderValue}</Text>
            </View>
          )
        : null}
      <View style={styles.functionBar}>
        <TouchableOpacity
          style={styles.functionItem}
          onPress={isLyric ? onShowCover : onShowLyric}
          activeOpacity={0.7}
        >
          <Icon name={isLyric ? 'album' : 'lyric-on'} size={18} color={tokens.textSecondary} />
          <Text size={11} color={tokens.textSecondary}>{isLyric ? t('player_show_cover') : t('player_show_lyric')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.functionItem}
          onPress={() => { setVolumeShown(!volumeShown) }}
          activeOpacity={0.7}
        >
          <Icon name={volumeShown ? 'volume-higt' : 'volume-medium'} size={18} color={volumeShown ? tokens.accentText : tokens.textSecondary} />
          <Text size={11} color={volumeShown ? tokens.accentText : tokens.textSecondary}>{t('player_volume')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.functionItem}
          onPress={handleDownload}
          activeOpacity={0.7}
        >
          <Icon name="download-2" size={18} color={menuVisible ? tokens.accentText : tokens.textSecondary} />
          <Text size={11} color={menuVisible ? tokens.accentText : tokens.textSecondary}>{t('player_download')}</Text>
        </TouchableOpacity>
      </View>
      {menuVisible
        ? (
            <View
              style={[
                styles.qualityDropdown,
                { backgroundColor: tokens.surfaceElevated, borderColor: tokens.border, shadowColor: tokens.shadow },
              ]}
            >
              {menus.map(quality => {
                const active = quality == downloadQuality
                return (
                  <TouchableOpacity
                    key={quality}
                    style={styles.qualityItem}
                    onPress={() => { handleSelectQuality(quality) }}
                    activeOpacity={0.7}
                  >
                    <Text size={13} color={active ? tokens.accentText : tokens.textPrimary}>{quality}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          )
        : null}
    </View>
  )
}

export default memo(({ pageIndex, onShowCover, onShowLyric }: {
  pageIndex: number
  onShowCover: () => void
  onShowLyric: () => void
}) => {
  const tokens = useUiTokens()
  const { nowPlayTime, maxPlayTime, progress, maxPlayTimeStr } = useProgress()
  const buffered = useBufferProgress()
  const remaining = formatPlayTime2(Math.max(maxPlayTime - nowPlayTime, 0))

  return (
    <View style={styles.container} nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_player}>
      <SongMeta />
      <View style={styles.progressFull}>
        <Progress progress={progress} duration={maxPlayTime} buffered={buffered} />
      </View>
      <View style={styles.timeRow}>
        <Text size={11} color={tokens.textMuted}>{maxPlayTimeStr}</Text>
        <Text size={11} color={tokens.textMuted}>-{remaining}</Text>
      </View>
      <Controls />
      <FunctionBar pageIndex={pageIndex} onShowCover={onShowCover} onShowLyric={onShowLyric} />
    </View>
  )
})

const styles = createStyle({
  container: {
    flexGrow: 1,
    flexShrink: 0,
    width: '100%',
    paddingHorizontal: 28,
    paddingTop: 14,
    paddingBottom: 4,
    justifyContent: 'flex-start',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 2,
    gap: 8,
  },
  metaInfo: {
    flexGrow: 1,
    flexShrink: 1,
  },
  metaName: {
    fontWeight: '700',
  },
  metaSinger: {
    marginTop: 2,
  },
  metaBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  qualityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    borderWidth: 0.8,
  },
  categoryText: {
    flexGrow: 1,
    flexShrink: 1,
  },
  heartBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 0.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressFull: {
    width: '100%',
    height: 18,
    marginTop: 12,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 2,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingTop: 16,
    paddingBottom: 0,
  },
  controlBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.8,
  },
  functionContainer: {
    position: 'relative',
  },
  functionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 34,
    paddingTop: 18,
  },
  functionItem: {
    minWidth: 60,
    paddingVertical: 5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  volumePanel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.md,
    borderWidth: 0.8,
  },
  volumeValue: {
    width: 28,
    textAlign: 'right',
  },
  qualityDropdown: {
    position: 'absolute',
    right: 0,
    bottom: 56,
    width: 112,
    borderRadius: 12,
    borderWidth: 0.8,
    paddingVertical: 4,
    elevation: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    zIndex: 30,
  },
  qualityItem: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
})
