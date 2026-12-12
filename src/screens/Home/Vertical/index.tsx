import Content from './Content'
import FloatingBottomBar from '../components/FloatingBottomBar'

export default () => {
  return (
    <>
      {/* 页面占满全屏，底栏作为悬浮层覆盖在页面内容之上 */}
      <Content />
      <FloatingBottomBar />
    </>
  )
}
