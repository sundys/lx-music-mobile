import { memo, useRef, useState } from 'react'
import { TextInput, TouchableOpacity, View } from 'react-native'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { createStyle } from '@/utils/tools'
import { useI18n } from '@/lang'

interface Props {
  /** 点击整条搜索框（非编辑模式） */
  onPress?: () => void
  /** 键盘提交搜索 */
  onSubmit?: (text: string) => void
  placeholder?: string
  value?: string
  onChangeText?: (text: string) => void
  /** 是否允许直接在胶囊内输入 */
  editable?: boolean
  autoFocus?: boolean
  /** 右侧额外按钮，例如设置图标 */
  right?: React.ReactNode
}

/**
 * 胶囊搜索框。默认只在胶囊内展示占位文案，点击后交给原搜索页处理，
 * 避免与既有搜索状态产生第二份数据源。
 */
export default memo(({
  onPress,
  onSubmit,
  placeholder,
  value,
  onChangeText,
  editable = false,
  autoFocus = false,
  right,
}: Props) => {
  const tokens = useUiTokens()
  const t = useI18n()
  const inputRef = useRef<TextInput>(null)
  const [innerText, setInnerText] = useState('')
  const text = value ?? innerText

  const handleChangeText = (next: string) => {
    setInnerText(next)
    onChangeText?.(next)
  }

  const content = editable
    ? (
        <View style={[styles.pill, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <Icon name="search-2" size={16} color={tokens.textMuted} />
          <TextInput
            ref={inputRef}
            style={[styles.input, { color: tokens.textPrimary }]}
            placeholder={placeholder ?? t('nav_search')}
            placeholderTextColor={tokens.textMuted}
            value={text}
            onChangeText={handleChangeText}
            onSubmitEditing={({ nativeEvent }) => { onSubmit?.(nativeEvent.text) }}
            returnKeyType="search"
            autoFocus={autoFocus}
            allowFontScaling
          />
          {text
            ? (
                <TouchableOpacity
                  style={styles.iconBtn}
                  onPress={() => { handleChangeText(''); onSubmit?.('') }}
                >
                  <Icon name="close" size={12} color={tokens.textMuted} />
                </TouchableOpacity>
              )
            : null}
        </View>
      )
    : (
        <TouchableOpacity
          style={[styles.pill, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
          activeOpacity={0.75}
          onPress={onPress}
        >
          <Icon name="search-2" size={16} color={tokens.textMuted} />
          <Text style={styles.placeholderText} size={14} color={tokens.textMuted} numberOfLines={1}>
            {placeholder ?? t('nav_search')}
          </Text>
          <Icon name="search-2" size={16} color={tokens.accent} />
        </TouchableOpacity>
      )

  return (
    <View style={styles.container}>
      {content}
      {right}
    </View>
  )
})

const styles = createStyle({
  container: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pill: {
    flexGrow: 1,
    flexShrink: 1,
    height: 40,
    borderRadius: Radius.pill,
    borderWidth: 0.8,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    paddingVertical: 0,
    fontSize: 14,
  },
  placeholderText: {
    flexGrow: 1,
    flexShrink: 1,
    paddingLeft: 2,
  },
  iconBtn: {
    padding: 6,
  },
})
