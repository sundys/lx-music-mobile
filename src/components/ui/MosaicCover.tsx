import { memo } from 'react'
import { View } from 'react-native'
import Image from '@/components/common/Image'
import { Icon } from '@/components/common/Icon'
import { useUiTokens, Radius } from '@/theme/uiTokens'
import { createStyle } from '@/utils/tools'

interface Props {
  pics: string[]
  size: number
  radius?: number
}

/**
 * 歌单组合封面：支持 1 / 2 / 3 / 4 张专辑封面，无图时显示主题占位。
 * 仅做 UI 展示，不作为歌单数据写回。
 */
export default memo(({ pics, size, radius = Radius.lg }: Props) => {
  const tokens = useUiTokens()
  const list = pics.filter(Boolean).slice(0, 4)
  const half = Math.floor((size - 2) / 2)

  return (
    <View style={[styles.container, { width: size, height: size, borderRadius: radius, backgroundColor: tokens.accentSoft }]}>
      {list.length == 0
        ? <Icon name="album" size={size * 0.34} color={tokens.accentText} />
        : list.length == 1
          ? <Image url={list[0]} style={{ width: size, height: size }} />
          : list.length == 2
            ? (
                <View style={styles.row}>
                  <Image url={list[0]} style={{ width: half, height: size }} />
                  <Image url={list[1]} style={{ width: size - half - 2, height: size }} />
                </View>
              )
            : list.length == 3
              ? (
                  <View style={styles.row}>
                    <Image url={list[0]} style={{ width: half, height: size }} />
                    <View style={styles.column}>
                      <Image url={list[1]} style={{ width: size - half - 2, height: half }} />
                      <Image url={list[2]} style={{ width: size - half - 2, height: size - half - 2 }} />
                    </View>
                  </View>
                )
              : (
                  <View style={styles.column}>
                    <View style={styles.row}>
                      <Image url={list[0]} style={{ width: half, height: half }} />
                      <Image url={list[1]} style={{ width: size - half - 2, height: half }} />
                    </View>
                    <View style={styles.row}>
                      <Image url={list[2]} style={{ width: half, height: size - half - 2 }} />
                      <Image url={list[3]} style={{ width: size - half - 2, height: size - half - 2 }} />
                    </View>
                  </View>
                )}
    </View>
  )
})

const styles = createStyle({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    gap: 2,
  },
  column: {
    flexDirection: 'column',
    gap: 2,
  },
})
