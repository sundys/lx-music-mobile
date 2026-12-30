import { useCallback, useEffect, useState } from 'react'
import { ScrollView, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import StatusBar from '@/components/common/StatusBar'
import { useStatusbarHeight } from '@/store/common/hook'
import { useI18n } from '@/lang'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { createStyle } from '@/utils/tools'
import { setNavActiveId } from '@/core/common'
import commonState from '@/store/common/state'
import { useBackHandler } from '@/utils/hooks/useBackHandler'
import { useHomeScreenTopRef } from '@/navigation'
import renderCategory, { isSettingCategoryId, SETTING_CATEGORIES, type SettingCategoryId } from './categories'

type CategoryState = SettingCategoryId | null

/**
 * 设置中心：分类首页 + 分类子页面。
 * 所有设置项仍复用原项目组件与全局设置状态。
 */
export default () => {
  const t = useI18n()
  const tokens = useUiTokens()
  const statusBarHeight = useStatusbarHeight()
  const isHomeTopRef = useHomeScreenTopRef()
  const [category, setCategory] = useState<CategoryState>(() => {
    const initial = global.lx.settingCategoryId
    return isSettingCategoryId(initial) ? initial : null
  })

  useEffect(() => {
    const handleOpen = (id: string) => {
      if (!id) {
        setCategory(null)
        global.lx.settingCategoryId = ''
        global.lx.settingReturnId = ''
        return
      }
      if (!isSettingCategoryId(id)) return
      setCategory(id)
      global.lx.settingCategoryId = id
    }
    global.app_event.on('openSettingCategory', handleOpen)
    return () => {
      global.app_event.off('openSettingCategory', handleOpen)
    }
  }, [])

  const goBack = useCallback(() => {
    // 首页被原生页面覆盖时，返回键交给原生栈处理
    if (!isHomeTopRef.current) return false
    if (category) {
      const returnId = global.lx.settingReturnId
      setCategory(null)
      global.lx.settingCategoryId = ''
      global.lx.settingReturnId = ''
      if (returnId) setNavActiveId(returnId as Parameters<typeof setNavActiveId>[0])
      return true
    }
    if (Object.keys(commonState.componentIds).length == 1 && commonState.navActiveId == 'nav_setting') {
      setNavActiveId(commonState.lastNavActiveId)
      return true
    }
    return false
  }, [category, isHomeTopRef])

  useBackHandler(goBack)

  const current = category ? SETTING_CATEGORIES.find(c => c.id == category) : null

  return (
    <View style={styles.container}>
      <StatusBar />
      <View style={{ height: statusBarHeight }} />
      <View style={styles.header}>
        {category
          ? (
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={goBack}
                accessibilityLabel={t('ui_back')}
              >
                <Icon name="chevron-left" size={20} color={tokens.textPrimary} />
              </TouchableOpacity>
            )
          : <View style={styles.iconBtn} />}
        <Text size={22} style={styles.title} color={tokens.textPrimary} numberOfLines={1}>
          {current ? t(current.titleKey) : t('settings_category_home_title')}
        </Text>
        <View style={styles.iconBtn} />
      </View>

      {category
        ? (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.categoryContent}
              keyboardShouldPersistTaps="always"
              showsVerticalScrollIndicator={false}
            >
              {renderCategory(category)}
              <View style={{ height: 24 }} />
            </ScrollView>
          )
        : (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.homeContent}
              showsVerticalScrollIndicator={false}
            >
              {SETTING_CATEGORIES.map(item => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.categoryItem, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
                  activeOpacity={0.8}
                  onPress={() => {
                    global.lx.settingReturnId = ''
                    setCategory(item.id)
                    global.lx.settingCategoryId = item.id
                  }}
                >
                  <View style={[styles.categoryIcon, { backgroundColor: tokens.accentSoft }]}>
                    <Icon name={item.icon} size={19} color={tokens.accentText} />
                  </View>
                  <View style={styles.categoryInfo}>
                    <Text size={15} color={tokens.textPrimary} style={styles.categoryTitle} numberOfLines={1}>
                      {t(item.titleKey)}
                    </Text>
                    <Text size={11} color={tokens.textSecondary} numberOfLines={1}>
                      {t(item.descKey)}
                    </Text>
                  </View>
                  <Icon name="chevron-right" size={14} color={tokens.textMuted} />
                </TouchableOpacity>
              ))}
              <View style={{ height: 24 }} />
            </ScrollView>
          )}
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
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 8,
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
    textAlign: 'center',
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  homeContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 110,
  },
  categoryContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 110,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.lg,
    borderWidth: 0.8,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 10,
    gap: 12,
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryInfo: {
    flexGrow: 1,
    flexShrink: 1,
  },
  categoryTitle: {
    fontWeight: '600',
    marginBottom: 3,
  },
})
