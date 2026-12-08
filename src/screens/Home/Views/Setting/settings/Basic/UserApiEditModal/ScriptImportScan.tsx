import { useRef, useImperativeHandle, forwardRef } from 'react'
import { toast } from '@/utils/tools'
import { httpFetch } from '@/utils/request'
import { scan } from '@/utils/nativeModules/qrScan'
import { handleImportScript } from './action'

// [FORK-QRSCAN] 自定义源扫码导入
// 扫到 http/https 链接后按在线导入的流程拉取脚本并导入，导入完成后停留在自定义源管理弹窗

export interface ScriptImportScanType {
  show: () => void
}

const MAX_SCRIPT_SIZE = 9_000_000

export default forwardRef<ScriptImportScanType, {}>((props, ref) => {
  const busyRef = useRef(false)

  const handleScan = async() => {
    if (busyRef.current) return
    busyRef.current = true
    try {
      let url = ''
      // 扫到非链接内容时继续扫码，直到扫到有效链接或用户取消
      while (!url) {
        let result: string | null
        try {
          result = await scan(global.i18n.t('user_api_scan_prompt'))
        } catch (error: any) {
          toast(global.i18n.t('user_api_scan_failed_tip', { message: error.message }), 'long')
          return
        }

        // 用户取消扫码，回到自定义源管理
        if (result == null) return

        const text = result.trim()
        if (/^https?:\/\//i.test(text)) {
          url = text
        } else {
          toast(global.i18n.t('user_api_scan_invalid_tip'), 'long')
        }
      }

      let script: string
      try {
        script = await httpFetch(url).promise.then(resp => resp.body) as string
      } catch (error: any) {
        toast(global.i18n.t('user_api_import_failed_tip', { message: error.message }), 'long')
        return
      }

      if (script.length > MAX_SCRIPT_SIZE) {
        toast(global.i18n.t('user_api_import_failed_tip', { message: 'Too large script' }), 'long')
        return
      }

      void handleImportScript(script)
    } finally {
      busyRef.current = false
    }
  }

  useImperativeHandle(ref, () => ({
    show() {
      void handleScan()
    },
  }))

  return null
})
