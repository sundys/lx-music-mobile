import { memo } from 'react'
import { TouchableOpacity, View, type StyleProp, type ViewStyle } from 'react-native'
import { useUiTokens, Radius } from '@/theme/uiTokens'

interface Props {
  children: React.ReactNode
  style?: StyleProp<ViewStyle>
  padding?: number
  radius?: number
  /** 更高的玻璃层，用于悬浮栏 */
  elevated?: boolean
  border?: boolean
  onPress?: () => void
  activeOpacity?: number
}

/**
 * 液态玻璃容器。
 *
 * 项目当前未安装原生模糊库，因此这里用「半透明 surface + 细描边 + 柔和阴影」
 * 实现降级玻璃效果，低端设备与所有 Android 版本都可用。
 */
export default memo(({
  children,
  style,
  padding = 12,
  radius = Radius.lg,
  elevated = false,
  border = true,
  onPress,
  activeOpacity = 0.85,
}: Props) => {
  const tokens = useUiTokens()
  const surfaceStyle: ViewStyle = {
    backgroundColor: elevated ? tokens.glassStrong : tokens.glass,
    borderRadius: radius,
    padding,
    borderWidth: border ? 0.8 : 0,
    borderColor: tokens.glassBorder,
    overflow: 'hidden',
  }

  if (onPress) {
    return (
      <TouchableOpacity
        style={[surfaceStyle, style]}
        activeOpacity={activeOpacity}
        onPress={onPress}
      >
        {children}
      </TouchableOpacity>
    )
  }
  return <View style={[surfaceStyle, style]}>{children}</View>
})
