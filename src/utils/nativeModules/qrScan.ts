import { NativeModules, PermissionsAndroid, Platform } from 'react-native'

const { QrScanModule } = NativeModules

// [FORK-QRSCAN] Android 原生扫码页的 JS 封装
// 返回扫描到的文本；用户取消扫码时返回 null
export const scan = async(prompt: string): Promise<string | null> => {
  // 扫码导入目前只有 Android 原生实现
  if (Platform.OS !== 'android') return null

  const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
    title: global.i18n.t('user_api_scan_permission_title'),
    message: global.i18n.t('user_api_scan_permission_message'),
    buttonPositive: global.i18n.t('ok'),
  })
  if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
    throw new Error(global.i18n.t('user_api_scan_permission_tip'))
  }

  return QrScanModule.scan(prompt) as Promise<string | null>
}
