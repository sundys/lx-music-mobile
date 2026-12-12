import { setNavActiveId } from '@/core/common'

/**
 * 打开设置中心的指定分类。
 * 保留原项目「设置」页作为 nav_setting，不做路由层重写。
 */
export const openSettingCategory = (id: string, returnId = '') => {
  global.lx.settingCategoryId = id
  global.lx.settingReturnId = returnId
  global.app_event.openSettingCategory(id)
  setNavActiveId('nav_setting')
}

/** 从首页 / 我的音乐进入设置分类首页 */
export const openSettingsHome = () => {
  global.lx.settingCategoryId = ''
  global.lx.settingReturnId = ''
  global.app_event.openSettingCategory('')
  setNavActiveId('nav_setting')
}
