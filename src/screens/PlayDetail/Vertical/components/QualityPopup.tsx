import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { ScrollView, TouchableOpacity, View } from 'react-native'
import Popup, { type PopupType } from '@/components/common/Popup'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { createStyle } from '@/utils/tools'

export interface QualityPopupType {
  show: (options: LX.Quality[], current: LX.Quality | null, onSelect: (quality: LX.Quality) => void, title?: string) => void
}

/** 音质选择弹层（播放 / 下载共用），选项来自当前音源可用音质 */
export default forwardRef<QualityPopupType>((props, ref) => {
  const tokens = useUiTokens()
  const [visible, setVisible] = useState(false)
  const popupRef = useRef<PopupType>(null)
  const [options, setOptions] = useState<LX.Quality[]>([])
  const [current, setCurrent] = useState<LX.Quality | null>(null)
  const [title, setTitle] = useState('')
  const onSelectRef = useRef<(quality: LX.Quality) => void>(() => {})

  useImperativeHandle(ref, () => ({
    show(options, current, onSelect, title) {
      setOptions(options)
      setCurrent(current)
      onSelectRef.current = onSelect
      setTitle(title ?? '')
      if (visible) popupRef.current?.setVisible(true)
      else {
        setVisible(true)
        requestAnimationFrame(() => { popupRef.current?.setVisible(true) })
      }
    },
  }))

  return visible
    ? (
        <Popup ref={popupRef} title={title}>
          <ScrollView>
            <View onStartShouldSetResponder={() => true} style={styles.content}>
              {options.map(quality => {
                const active = current == quality
                return (
                  <TouchableOpacity
                    key={quality}
                    style={[styles.row, { borderColor: tokens.border }, active ? { backgroundColor: tokens.accentSoft } : null]}
                    onPress={() => {
                      onSelectRef.current(quality)
                      popupRef.current?.setVisible(false)
                    }}
                  >
                    <Text size={14} color={active ? tokens.accentText : tokens.textPrimary}>{quality}</Text>
                    {active ? <Icon name="checkbox-marked" size={16} color={tokens.accentText} /> : null}
                  </TouchableOpacity>
                )
              })}
            </View>
          </ScrollView>
        </Popup>
      )
    : null
})

const styles = createStyle({
  content: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: Radius.md,
    borderWidth: 0.8,
    marginBottom: 8,
  },
})
