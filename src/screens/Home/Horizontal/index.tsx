import { View } from 'react-native'
import StatusBar from '@/components/common/StatusBar'
import Header from './Header'
import Main from './Main'
import { createStyle } from '@/utils/tools'
import FloatingBottomBar from '../components/FloatingBottomBar'

const styles = createStyle({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    overflow: 'hidden',
  },
})

export default () => {
  return (
    <>
      <StatusBar />
      <View style={styles.container}>
        <View style={styles.content}>
          <Header />
          <Main />
          <FloatingBottomBar />
        </View>
      </View>
    </>
  )
}
