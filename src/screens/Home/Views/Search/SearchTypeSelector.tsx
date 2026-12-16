import { useEffect, useMemo, useState } from 'react'
import { TouchableOpacity, View } from 'react-native'

import { createStyle } from '@/utils/tools'
import { type SearchType } from '@/store/search/state'
import { useI18n } from '@/lang'
import Text from '@/components/common/Text'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { getSearchSetting } from '@/utils/data'

const SEARCH_TYPE_LIST = [
  'music',
  'songlist',
] as const

export default () => {
  const t = useI18n()
  const tokens = useUiTokens()
  const [type, setType] = useState<SearchType>('music')

  useEffect(() => {
    void getSearchSetting().then(info => {
      setType(info.type)
    })
  }, [])

  const list = useMemo(() => {
    return SEARCH_TYPE_LIST.map(id => ({ label: t(`search_type_${id}`), id }))
  }, [t])

  const handleTypeChange = (nextType: SearchType) => {
    if (nextType == type) return
    setType(nextType)
    global.app_event.searchTypeChanged(nextType)
  }

  const activeTextColor = tokens.isDark ? '#12141A' : '#FFFFFF'

  return (
    <View style={[styles.container, { backgroundColor: tokens.accentSoft, borderColor: tokens.border }]}>
      {
        list.map(item => {
          const active = type == item.id
          return (
            <TouchableOpacity
              style={[styles.button, active ? { backgroundColor: tokens.accent } : null]}
              onPress={() => { handleTypeChange(item.id) }}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              key={item.id}
            >
              <Text
                style={styles.buttonText}
                size={12}
                color={active ? activeTextColor : tokens.textSecondary}
                numberOfLines={1}
              >{item.label}</Text>
            </TouchableOpacity>
          )
        })
      }
    </View>
  )
}

const styles = createStyle({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 0,
    flexShrink: 0,
    height: 34,
    padding: 3,
    borderRadius: Radius.pill,
    borderWidth: 0.8,
  },
  button: {
    height: '100%',
    justifyContent: 'center',
    paddingLeft: 10,
    paddingRight: 10,
    borderRadius: Radius.pill,
  },
  buttonText: {
    textAlign: 'center',
    fontWeight: '600',
  },
})
