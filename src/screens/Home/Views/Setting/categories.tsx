import { memo } from 'react'
import Section from './components/Section'
import Theme from './settings/Theme'
import Language from './settings/Basic/Language'
import Source from './settings/Basic/Source'
import SourceName from './settings/Basic/SourceName'
import IsStartupAutoPlay from './settings/Basic/IsStartupAutoPlay'
import IsStartupPushPlayDetailScreen from './settings/Basic/IsStartupPushPlayDetailScreen'
import IsShowBackBtn from './settings/Basic/IsShowBackBtn'
import IsShowExitBtn from './settings/Basic/IsShowExitBtn'
import IsAutoHidePlayBar from './settings/Basic/IsAutoHidePlayBar'
import IsHomePageScroll from './settings/Basic/IsHomePageScroll'
import IsAllowProgressBarSeek from './settings/Basic/IsAllowProgressBarSeek'
import IsUseSystemFileSelector from './settings/Basic/IsUseSystemFileSelector'
import IsAlwaysKeepStatusbarHeight from './settings/Basic/IsAlwaysKeepStatusbarHeight'
import DrawerLayoutPosition from './settings/Basic/DrawerLayoutPosition'
import FontSize from './settings/Basic/FontSize'
import ShareType from './settings/Basic/ShareType'
import Search from './settings/Search'
import List from './settings/List'
import Player from './settings/Player'
import Download from './settings/Download'
import LyricDesktop from './settings/LyricDesktop'
import IsShowLyricTranslation from './settings/Player/IsShowLyricTranslation'
import IsShowLyricRoma from './settings/Player/IsShowLyricRoma'
import IsS2T from './settings/Player/IsS2T'
import Sync from './settings/Sync'
import Backup from './settings/Backup'
import Other from './settings/Other'
import Version from './settings/Version'
import About from './settings/About'
import { useI18n } from '@/lang'

export const SETTING_CATEGORY_IDS = [
  'theme',
  'language',
  'basic',
  'source',
  'player',
  'download',
  'lyric',
  'data',
  'other',
  'about',
] as const

export type SettingCategoryId = typeof SETTING_CATEGORY_IDS[number]

export interface SettingCategory {
  id: SettingCategoryId
  icon: string
  titleKey: `settings_category_${SettingCategoryId}`
  descKey: `settings_category_${SettingCategoryId}_desc`
}

export const SETTING_CATEGORIES: SettingCategory[] = SETTING_CATEGORY_IDS.map(id => ({
  id,
  icon: {
    theme: 'logo',
    language: 'help',
    basic: 'home',
    source: 'music_time',
    player: 'play',
    download: 'download-2',
    lyric: 'lyric-on',
    data: 'sd-card',
    other: 'available_updates',
    about: 'comment',
  }[id],
  titleKey: `settings_category_${id}` as SettingCategory['titleKey'],
  descKey: `settings_category_${id}_desc` as SettingCategory['descKey'],
}))

export const isSettingCategoryId = (id: string): id is SettingCategoryId => {
  return (SETTING_CATEGORY_IDS as readonly string[]).includes(id)
}

/** 基本设置：不含主题 / 语言 / 音源（这三类有独立入口） */
const BasicSection = memo(() => {
  const t = useI18n()
  return (
    <>
      <Section title={t('settings_category_basic')}>
        <IsStartupAutoPlay />
        <IsStartupPushPlayDetailScreen />
        <IsShowBackBtn />
        <IsShowExitBtn />
        <IsAutoHidePlayBar />
        <IsHomePageScroll />
        <IsAllowProgressBarSeek />
        <IsUseSystemFileSelector />
        <IsAlwaysKeepStatusbarHeight />
        <DrawerLayoutPosition />
        <FontSize />
        <ShareType />
      </Section>
      <Search />
      <List />
    </>
  )
})

const PlayerSection = memo(() => {
  return <Player />
})

const LyricSection = memo(() => {
  const t = useI18n()
  return (
    <>
      <Section title={t('settings_category_lyric')}>
        <IsShowLyricTranslation />
        <IsShowLyricRoma />
        <IsS2T />
      </Section>
      <LyricDesktop />
    </>
  )
})

const DownloadSection = memo(() => {
  const t = useI18n()
  return (
    <Section title={t('settings_category_download')}>
      <Download />
    </Section>
  )
})

const OtherSection = memo(() => {
  return (
    <>
      <Other />
      <Version />
    </>
  )
})

const renderCategory = (id: SettingCategoryId) => {
  switch (id) {
    case 'theme': return <Theme />
    case 'language': return <Language />
    case 'basic': return <BasicSection />
    case 'source': return <><Source /><SourceName /></>
    case 'player': return <PlayerSection />
    case 'download': return <DownloadSection />
    case 'lyric': return <LyricSection />
    case 'data': return <><Sync /><Backup /></>
    case 'other': return <OtherSection />
    case 'about': return <About />
  }
}

export default renderCategory
