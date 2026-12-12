import { View } from 'react-native'
import Header from './Header'
import Main from './Main'
import { createStyle } from '@/utils/tools'

/**
 * 首页容器。
 * 按新 UI 要求隐藏原全局侧边栏，仅保留页面头部与主内容。
 */
const Content = () => {
  return (
    <View style={styles.container}>
      <Header />
      <Main />
    </View>
  )
}

const styles = createStyle({
  container: {
    flex: 1,
  },
})

export default Content
