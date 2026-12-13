import { forwardRef, useImperativeHandle, useState } from 'react'
import { TouchableOpacity, View } from 'react-native'

import { Icon } from '@/components/common/Icon'
import { BorderWidths } from '@/theme'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'

export interface ActiveListProps {
  onShowSearchBar: () => void
  onScrollToTop: () => void
}
export interface ActiveListType {
  setVisibleBar: (visible: boolean) => void
}

/**
 * 列表顶部操作栏。
 * 新 UI 中隐藏了列表标题与侧边栏入口，只保留搜索按钮。
 */
export default forwardRef<ActiveListType, ActiveListProps>(({ onShowSearchBar }, ref) => {
  const theme = useTheme()
  const [visibleBar, setVisibleBar] = useState(true)

  useImperativeHandle(ref, () => ({
    setVisibleBar(visible) {
      setVisibleBar(visible)
    },
  }))

  return (
    <View
      style={{
        ...styles.searchRow,
        opacity: visibleBar ? 1 : 0,
        borderBottomColor: theme['c-border-background'],
      }}
    >
      <TouchableOpacity style={styles.searchBtn} onPress={onShowSearchBar}>
        <Icon color={theme['c-button-font']} name="search-2" />
      </TouchableOpacity>
    </View>
  )
})

const styles = createStyle({
  searchRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    height: 36,
    alignItems: 'center',
    borderBottomWidth: BorderWidths.normal,
  },
  searchBtn: {
    width: 46,
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
  },
})
