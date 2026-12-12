import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import Menu, { type Menus, type MenuType, type Position } from '@/components/common/Menu'
import MusicAddModal, { type MusicAddModalType } from '@/components/MusicAddModal'
import { useI18n } from '@/lang'
import { removeListMusics } from '@/core/list'
import { playListById } from '@/core/player/player'
import { addTempPlayList } from '@/core/player/tempPlayList'
import { confirmDialog } from '@/utils/tools'
import {
  clearMusicUrl,
  handleDislikeMusic,
  handleDownload,
  handleShare,
  handleShowMusicSourceDetail,
} from '@/components/OnlineList/listAction'
import { LIST_IDS } from '@/config/constant'

export interface SongMenuSelectInfo {
  musicInfo: LX.Music.MusicInfo
  listId: string
  index: number
}

export interface SongMenuType {
  show: (info: SongMenuSelectInfo, position: Position) => void
}

/**
 * 通用歌曲菜单：组件与 action 均复用项目已有实现。
 * 用于首页、最近播放等自绘列表。
 */
export default forwardRef<SongMenuType>((props, ref) => {
  const t = useI18n()
  const menuRef = useRef<MenuType>(null)
  const addModalRef = useRef<MusicAddModalType>(null)
  const selectInfoRef = useRef<SongMenuSelectInfo>({
    musicInfo: null as unknown as LX.Music.MusicInfo,
    listId: '',
    index: 0,
  })
  const [menus, setMenus] = useState<Menus>([])
  const [visible, setVisible] = useState(false)

  const buildMenus = (info: SongMenuSelectInfo): Menus => {
    const isLocal = info.musicInfo.source == 'local'
    return [
      { action: 'play', label: t('play') },
      { action: 'playLater', label: t('play_later') },
      { action: 'download', disabled: isLocal, label: t('nav_download') },
      { action: 'add', label: t('add_to') },
      { action: 'copyName', label: t('copy_name') },
      { action: 'musicSourceDetail', disabled: isLocal, label: t('music_source_detail') },
      { action: 'removeCache', label: t('list_remove_cache') },
      { action: 'dislike', label: t('dislike') },
      { action: 'remove', disabled: info.listId == LIST_IDS.DOWNLOAD, label: t('delete') },
    ]
  }

  useImperativeHandle(ref, () => ({
    show(info, position) {
      selectInfoRef.current = info
      setMenus(buildMenus(info))
      if (visible) menuRef.current?.show(position)
      else {
        setVisible(true)
        requestAnimationFrame(() => {
          menuRef.current?.show(position)
        })
      }
    },
  }))

  const handlePress = (menu: Menus[number]) => {
    const info = selectInfoRef.current
    const { musicInfo, listId } = info
    const onlineInfo = musicInfo.source == 'local' ? null : musicInfo
    switch (menu.action) {
      case 'play':
        void playListById(listId, musicInfo.id)
        break
      case 'playLater':
        if (onlineInfo) addTempPlayList([{ listId: '', musicInfo: onlineInfo }])
        else addTempPlayList([{ listId: '', musicInfo }])
        break
      case 'download':
        if (onlineInfo) void handleDownload(onlineInfo)
        break
      case 'add':
        addModalRef.current?.show({ musicInfo, isMove: false, listId })
        break
      case 'copyName':
        if (onlineInfo) handleShare(onlineInfo)
        break
      case 'musicSourceDetail':
        if (onlineInfo) void handleShowMusicSourceDetail(onlineInfo)
        break
      case 'removeCache':
        if (onlineInfo) void clearMusicUrl(onlineInfo)
        break
      case 'dislike':
        if (onlineInfo) void handleDislikeMusic(onlineInfo)
        break
      case 'remove':
        void confirmDialog({
          message: global.i18n.t('list_remove_tip', { name: musicInfo.name }),
          confirmButtonText: global.i18n.t('list_remove_tip_button'),
        }).then(result => {
          if (!result) return
          void removeListMusics(listId, [musicInfo.id])
        })
        break
    }
  }

  return (
    <>
      {visible
        ? <Menu ref={menuRef} menus={menus} onPress={handlePress} />
        : null}
      <MusicAddModal ref={addModalRef} />
    </>
  )
})
