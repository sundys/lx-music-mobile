import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { FlatList, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import Image from '@/components/common/Image'
import { Icon } from '@/components/common/Icon'
import StatusBar from '@/components/common/StatusBar'
import { confirmDialog, createStyle, toast } from '@/utils/tools'
import { readMusicDownloadDirectory, removeMusicDownloadTarget } from '@/utils/fs'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { useI18n } from '@/lang'
import { sizeFormate } from '@/utils'
import {
  getDownloadTasks,
  pauseAllDownloads,
  pauseDownloadTask,
  removeDownloadTask,
  resumeAllDownloads,
  resumeDownloadTask,
  downloadMusicToLocal,
} from '@/core/music/downloader'
import { handleFileMusicAction } from '@/core/init/deeplink/fileAction'
import { openSettingCategory } from '@/screens/Home/Views/Setting/nav'
import { useUiTokens, Radius } from '@/theme/uiTokens'

const TABS = [
  { id: 'downloading', label: 'download_tab_downloading', icon: 'download-2' },
  { id: 'completed', label: 'download_tab_completed', icon: 'checkbox-marked' },
  { id: 'failed', label: 'download_tab_failed', icon: 'close' },
]

const ProgressBar = memo(({ progress, speed }) => {
  const tokens = useUiTokens()
  return (
    <View style={styles.progressWrap}>
      <View style={[styles.progressTrack, { backgroundColor: tokens.surface }]}>
        <View style={[styles.progressBar, { width: `${Math.max(0, Math.min(progress, 1)) * 100}%`, backgroundColor: tokens.accent }]} />
      </View>
      {speed ? <Text size={10} color={tokens.textMuted} style={styles.speed}>{speed}</Text> : null}
    </View>
  )
})

const StatusPill = ({ status, text }) => {
  const tokens = useUiTokens()
  const color = status == 'error' ? tokens.danger : status == 'completed' ? tokens.success : status == 'paused' ? tokens.textSecondary : tokens.accentText
  return (
    <View style={[styles.statusPill, { backgroundColor: tokens.surface }]}>
      <Text size={10} color={color} numberOfLines={1}>{text}</Text>
    </View>
  )
}

const ActionBtn = ({ icon, color, onPress, onLongPress, label }) => {
  const tokens = useUiTokens()
  return (
    <TouchableOpacity
      style={[styles.actionBtn, { backgroundColor: tokens.surface }]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.7}
      accessibilityLabel={label}
    >
      <Icon name={icon} size={16} color={color ?? tokens.textPrimary} />
    </TouchableOpacity>
  )
}

export default () => {
  const t = useI18n()
  const tokens = useUiTokens()
  const navActiveId = useNavActiveId()
  const statusBarHeight = useStatusbarHeight()
  const [activeTab, setActiveTab] = useState('downloading')
  const [tasks, setTasks] = useState([])
  const [files, setFiles] = useState([])

  const refresh = useCallback(async() => {
    try {
      const taskList = getDownloadTasks()
      const fileList = await readMusicDownloadDirectory()
      setTasks(taskList)
      setFiles(fileList.filter(item => item.isFile))
    } catch {
      setTasks(getDownloadTasks())
      setFiles([])
    }
  }, [])

  useEffect(() => {
    if (navActiveId == 'nav_download') {
      refresh().catch(() => {})
    }
  }, [navActiveId, refresh])

  useEffect(() => {
    const handleDownloadListUpdate = () => {
      if (navActiveId == 'nav_download') refresh().catch(() => {})
    }
    global.app_event.on('downloadListUpdate', handleDownloadListUpdate)
    return () => {
      global.app_event.off('downloadListUpdate', handleDownloadListUpdate)
    }
  }, [navActiveId, refresh])

  const taskItems = useMemo(() => tasks.map(task => ({
    key: `task:${task.id}`,
    taskId: task.id,
    musicInfo: task.musicInfo,
    name: task.musicInfo?.name ?? task.fileName ?? '',
    singer: task.musicInfo?.singer ?? '',
    fileName: task.fileName,
    path: task.filePath,
    status: task.status,
    statusText: task.errorMessage || task.statusText,
    progress: task.progress,
    downloaded: task.downloaded,
    total: task.total,
    speed: task.speed,
    quality: task.quality,
    size: task.total || null,
  })), [tasks])

  const completedTasks = useMemo(() => taskItems.filter(item => item.status == 'completed'), [taskItems])
  const taskPaths = useMemo(() => new Set(completedTasks.map(item => item.path).filter(Boolean)), [completedTasks])
  const taskFileNames = useMemo(() => new Set(completedTasks
    .map(item => item.fileName || item.path?.split(/[\\/]/).pop())
    .filter(Boolean)), [completedTasks])
  const fileItems = useMemo(() => files
    .filter(item => !taskPaths.has(item.path) && !taskFileNames.has(item.name))
    .map(item => {
      const baseName = item.name.replace(/\.[^.]+$/, '')
      const [name, ...singers] = baseName.split(' - ')
      return {
        key: `file:${item.path}`,
        taskId: null,
        musicInfo: null,
        name: name || baseName,
        singer: singers.join(' - '),
        fileName: item.name,
        path: item.path,
        status: 'completed',
        statusText: t('download_tab_completed'),
        progress: 1,
        downloaded: item.size,
        total: item.size,
        speed: '',
        quality: '',
      }
    }), [files, taskPaths, taskFileNames, t])

  const downloading = useMemo(() => taskItems.filter(item => item.status == 'run' || item.status == 'waiting' || item.status == 'paused'), [taskItems])
  const completed = useMemo(() => [...completedTasks, ...fileItems], [completedTasks, fileItems])
  const failed = useMemo(() => taskItems.filter(item => item.status == 'error'), [taskItems])

  const currentList = activeTab == 'downloading' ? downloading : activeTab == 'completed' ? completed : failed
  const hasRunning = downloading.some(item => item.status == 'run' || item.status == 'waiting')
  const hasPaused = downloading.some(item => item.status == 'paused')

  const handlePlay = async(item) => {
    if (!item.path) return
    await handleFileMusicAction({ path: item.path, name: item.name })
  }

  const handleRemoveRecord = async(item) => {
    if (item.taskId) {
      if (!await confirmDialog({
        title: '删除下载记录',
        message: `确定删除 ${item.name} 的下载记录吗？\n长按删除按钮可直接删除文件。`,
      })) return
      await removeDownloadTask(item.taskId, false)
    } else {
      await handleRemoveFile(item)
      return
    }
    await refresh()
  }

  const handleRemoveFile = async(item) => {
    if (!item.path) return
    if (!await confirmDialog({
      title: '删除下载文件',
      message: `确定删除 ${item.name} 吗？`,
    })) return
    if (item.taskId) {
      await removeDownloadTask(item.taskId, true)
    } else {
      await removeMusicDownloadTarget(item.path)
      global.app_event.downloadListUpdate()
    }
    await refresh()
  }

  const handleRetry = (item) => {
    if (!item.musicInfo) return
    downloadMusicToLocal(item.musicInfo).catch(() => {})
  }

  const handleBatch = () => {
    if (hasRunning) {
      pauseAllDownloads()
      toast(t('download_batch_tip_running'))
    } else if (hasPaused) {
      resumeAllDownloads().then(() => { toast(t('download_batch_tip_resumed')) }).catch(() => {})
    }
  }

  const renderRow = ({ item }) => {
    const isRunning = item.status == 'run' || item.status == 'waiting'
    const isPaused = item.status == 'paused'
    const isFailed = item.status == 'error'
    const isCompleted = item.status == 'completed'
    const sizeText = item.total > 0
      ? `${sizeFormate(item.downloaded || 0)} / ${sizeFormate(item.total)}`
      : item.size != null ? sizeFormate(item.size) : ''
    const subtitle = [item.singer, item.quality, sizeText].filter(Boolean).join(' · ')

    return (
      <View style={[styles.row, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
        <View style={styles.picWrap}>
          <Image url={item.musicInfo?.meta?.picUrl ?? null} style={styles.pic} />
          {isCompleted ? (
            <View style={[styles.picBadge, { backgroundColor: tokens.success }]}>
              <Icon name="checkbox-marked" size={10} color="#fff" />
            </View>
          ) : null}
        </View>
        <View style={styles.rowInfo}>
          <Text size={14} numberOfLines={1} color={tokens.textPrimary} style={styles.rowName}>{item.name}</Text>
          <Text size={11} numberOfLines={1} color={tokens.textSecondary}>
            {isFailed ? (item.errorMessage || t('download_tab_failed')) : subtitle}
          </Text>
          {isRunning ? <ProgressBar progress={item.progress || 0} speed={item.speed} /> : null}
          {isPaused ? <StatusPill status="paused" text={t('download_paused')} /> : null}
        </View>
        <View style={styles.rowActions}>
          {isCompleted ? <ActionBtn icon="play-outline" label={t('play')} onPress={() => { handlePlay(item).catch(() => {}) }} /> : null}
          {isRunning ? (
            <ActionBtn
              icon="pause"
              label={t('download_pause_all')}
              onPress={() => { if (item.taskId) pauseDownloadTask(item.taskId) }}
            />
          ) : null}
          {isPaused ? (
            <ActionBtn
              icon="play"
              label={t('download_resume_all')}
              onPress={() => { if (item.taskId) resumeDownloadTask(item.taskId).catch(() => {}) }}
            />
          ) : null}
          {isFailed ? <ActionBtn icon="play-outline" label={t('download_retry')} onPress={() => handleRetry(item)} /> : null}
          {item.path ? (
            <ActionBtn
              icon="remove"
              color={tokens.danger}
              label={t('delete')}
              onPress={() => { handleRemoveRecord(item).catch(() => {}) }}
              onLongPress={() => { handleRemoveFile(item).catch(() => {}) }}
            />
          ) : null}
        </View>
      </View>
    )
  }

  const emptyText = activeTab == 'downloading'
    ? t('download_empty_running')
    : activeTab == 'completed' ? t('download_empty_completed') : t('download_empty_failed')

  return (
    <View style={styles.container}>
      <StatusBar />
      <View style={{ height: statusBarHeight }} />
      <View style={styles.header}>
        <Text size={26} color={tokens.textPrimary} style={styles.title}>{t('download_title')}</Text>
        <TouchableOpacity
          style={[styles.settingBtn, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
          onPress={() => openSettingCategory('download', 'nav_download')}
          accessibilityLabel={t('download_open_settings')}
        >
          <Icon name="setting" size={18} color={tokens.textPrimary} />
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        {TABS.map(tab => {
          const active = tab.id == activeTab
          const count = tab.id == 'downloading' ? downloading.length : tab.id == 'completed' ? completed.length : failed.length
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tab, { backgroundColor: active ? tokens.accentSoft : 'transparent' }]}
              onPress={() => setActiveTab(tab.id)}
              activeOpacity={0.75}
            >
              <Icon name={tab.icon} size={15} color={active ? tokens.accentText : tokens.textSecondary} />
              <Text size={15} color={active ? tokens.accentText : tokens.textSecondary} numberOfLines={1} style={styles.tabText}>
                {t(tab.label)}{count ? ` ${count}` : ''}
              </Text>
            </TouchableOpacity>
          )
        })}
      </View>

      {currentList.length
        ? (
            <FlatList
              data={currentList}
              keyExtractor={item => item.key}
              contentContainerStyle={styles.list}
              renderItem={renderRow}
            />
          )
        : (
            <View style={styles.empty}>
              <Icon name="download-2" size={34} color={tokens.textMuted} />
              <Text size={13} color={tokens.textSecondary} style={styles.emptyText}>{emptyText}</Text>
            </View>
          )}

      {activeTab == 'downloading' && (hasRunning || hasPaused)
        ? (
            <TouchableOpacity
              style={[styles.batchBtn, { backgroundColor: tokens.accent, shadowColor: tokens.shadow }]}
              onPress={handleBatch}
              activeOpacity={0.85}
            >
              <Icon name={hasRunning ? 'pause' : 'play'} size={16} color={tokens.isDark ? '#12141A' : '#FFFFFF'} />
              <Text size={13} color={tokens.isDark ? '#12141A' : '#FFFFFF'} style={styles.batchText}>
                {hasRunning ? t('download_pause_all') : t('download_resume_all')}
              </Text>
            </TouchableOpacity>
          )
        : null}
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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
  },
  title: {
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  settingBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 0.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    gap: 6,
    marginBottom: 8,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.pill,
  },
  tabText: {
    fontWeight: '700',
  },
  list: {
    paddingHorizontal: 12,
    paddingBottom: 120,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.lg,
    borderWidth: 0.8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 8,
  },
  picWrap: {
    width: 46,
    height: 46,
    borderRadius: Radius.md,
  },
  pic: {
    width: 46,
    height: 46,
    borderRadius: Radius.md,
  },
  picBadge: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowInfo: {
    flexGrow: 1,
    flexShrink: 1,
    paddingLeft: 10,
    paddingRight: 6,
  },
  rowName: {
    fontWeight: '600',
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    marginTop: 6,
  },
  progressWrap: {
    marginTop: 6,
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
  },
  speed: {
    marginTop: 3,
  },
  empty: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
  },
  emptyText: {
    marginTop: 10,
  },
  batchBtn: {
    position: 'absolute',
    right: 18,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: Radius.pill,
    elevation: 5,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  batchText: {
    fontWeight: '600',
  },
})
