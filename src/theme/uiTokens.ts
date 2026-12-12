import { useMemo } from 'react'
import { useTheme } from '@/store/theme/hook'

/**
 * 新 UI 体系的语义化 token。
 *
 * 所有值都从项目已有的主题色板派生，保证：
 * - 深度兼容原有主题（自定义主题、动态背景、字体阴影）
 * - 深色 / 浅色主题共用同一套组件结构
 * - 不引入新的主题持久化字段
 */
export interface UiTokens {
  isDark: boolean
  /** 页面底色 */
  background: string
  /** 卡片、列表容器 */
  surface: string
  /** 悬浮卡片、弹层 */
  surfaceElevated: string
  /** 半透明玻璃容器（无模糊库时的降级实现） */
  glass: string
  /** 更强的玻璃层，用于底部悬浮栏 */
  glassStrong: string
  /** 玻璃边缘描边 */
  glassBorder: string
  /** 主文字 */
  textPrimary: string
  /** 副标题、说明文字 */
  textSecondary: string
  /** 弱化信息 */
  textMuted: string
  /** 主强调色（跟随用户主题色） */
  accent: string
  /** 选中背景 */
  accentSoft: string
  /** 强调色文字（用于 accentSoft 背景之上） */
  accentText: string
  /** 细边框 */
  border: string
  /** 删除、失败、红色收藏心形 */
  danger: string
  /** 成功、下载完成 */
  success: string
  /** 阴影颜色 */
  shadow: string
}

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const

export const Radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const

/** 底部悬浮栏预留高度（不含额外安全间距） */
export const FLOATING_BAR_HEIGHT = 78

export const useUiTokens = (): UiTokens => {
  const theme = useTheme()
  return useMemo(() => {
    const isDark = !!theme.isDark
    return {
      isDark,
      background: theme['c-content-background'],
      surface: theme['c-primary-light-900-alpha-500'],
      surfaceElevated: isDark ? theme['c-primary-light-800-alpha-500'] : theme['c-primary-light-1000'],
      glass: isDark ? theme['c-primary-light-800-alpha-500'] : theme['c-primary-light-1000-alpha-800'],
      glassStrong: isDark ? theme['c-primary-light-700-alpha-500'] : theme['c-primary-light-1000'],
      glassBorder: isDark ? 'rgba(255,255,255,0.13)' : 'rgba(255,255,255,0.85)',
      textPrimary: theme['c-font'],
      textSecondary: theme['c-font-label'],
      textMuted: theme['c-450'],
      accent: theme['c-primary'],
      accentSoft: theme['c-primary-background'],
      accentText: theme['c-primary-font'],
      border: theme['c-border-background'],
      danger: isDark ? '#FF6B7D' : '#E5485D',
      success: isDark ? '#4BD6A0' : '#159B70',
      shadow: isDark ? 'rgba(0,0,0,0.55)' : 'rgba(30,35,55,0.16)',
    }
  }, [theme])
}
