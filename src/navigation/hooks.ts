import { useEffect, useRef } from 'react'
import { type EmitterSubscription } from 'react-native'
import { Navigation } from 'react-native-navigation'
import { HOME_SCREEN } from './screenNames'

/**
 * 跟踪首页是否处于最上层（未被歌单详情、播放页等原生页面覆盖）。
 * 返回键监听在原生页面压栈后仍会触发，首页的返回拦截必须先判断自己是否在最上层，
 * 否则会吞掉原生页面的返回操作。
 */
export const useHomeScreenTopRef = () => {
  const isTopRef = useRef(true)

  useEffect(() => {
    const appearListener = Navigation.events().registerComponentDidAppearListener(({ componentName }) => {
      isTopRef.current = componentName == HOME_SCREEN
    })
    const disappearListener = Navigation.events().registerComponentDidDisappearListener(({ componentName }) => {
      if (componentName == HOME_SCREEN) isTopRef.current = false
    })
    return () => {
      appearListener.remove()
      disappearListener.remove()
    }
  }, [])

  return isTopRef
}

export const useNavigationCommandComplete = (callback = () => {}) => {
  useEffect(() => {
    // Register the listener to all events related to our component
    let commandCompletedListener: EmitterSubscription | null = Navigation.events().registerCommandCompletedListener(({ commandId }) => {
      callback()
      if (!commandCompletedListener) return
      commandCompletedListener.remove()
      commandCompletedListener = null
    })
    return () => {
      // Make sure to unregister the listener during cleanup
      if (!commandCompletedListener) return
      commandCompletedListener.remove()
      commandCompletedListener = null
    }
  }, [callback])
}
export const useNavigationComponentDidAppear = (componentId: string, callback = () => {}) => {
  useEffect(() => {
    const listener = {
      componentDidAppear: () => {
        callback()
      },
    }
    // Register the listener to all events related to our component
    const unsubscribe = Navigation.events().registerComponentListener(listener, componentId)
    return () => {
      // Make sure to unregister the listener during cleanup
      unsubscribe.remove()
    }
  }, [callback, componentId])
}

export const onNavigationComponentDidDisappearEvent = (componentId: string, callback = () => {}) => {
  const listener = {
    componentDidDisappear: () => {
      callback()
    },
  }
  const unsubscribe = Navigation.events().registerComponentListener(listener, componentId)
  return unsubscribe
}

export const useNavigationComponentDidDisappear = (componentId: string, callback = () => {}) => {
  useEffect(() => {
    const unsubscribe = onNavigationComponentDidDisappearEvent(componentId, callback)
    return () => {
      // Make sure to unregister the listener during cleanup
      unsubscribe.remove()
    }
  }, [callback, componentId])
}
