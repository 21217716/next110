import { useEffect, useState } from 'react'
import AMapLoader from '@amap/amap-jsapi-loader'

type Status = 'idle' | 'loading' | 'ready' | 'error' | 'no-key'

// 高德地图命名空间（运行时注入，类型宽松处理）
type AnyAMap = any

let cached: AnyAMap | null = null
let loadingPromise: Promise<AnyAMap> | null = null

/** 加载高德地图 JS API；未配置 Key 时返回 no-key 状态 */
export function useAMap() {
  const [status, setStatus] = useState<Status>('idle')
  const [amap, setAmap] = useState<AnyAMap | null>(null)

  useEffect(() => {
    const key = import.meta.env.VITE_AMAP_KEY
    const securityCode = import.meta.env.VITE_AMAP_SECURITY_CODE

    if (!key || key.includes('请填写')) {
      setStatus('no-key')
      return
    }

    // 安全密钥配置（JS API 2.0 推荐）
    if (securityCode && !securityCode.includes('请填写')) {
      // @ts-ignore 全局变量
      window._AMapSecurityConfig = { securityJsCode: securityCode }
    }

    let cancelled = false

    async function load() {
      if (cached) {
        setStatus('ready')
        setAmap(cached)
        return
      }
      setStatus('loading')
      try {
        if (!loadingPromise) {
          loadingPromise = AMapLoader.load({
            key: key as string,
            version: '2.0',
            plugins: [
              'AMap.Scale',
              'AMap.ToolBar',
            ],
          })
        }
        const ns = await loadingPromise
        if (cancelled) return
        cached = ns
        setStatus('ready')
        setAmap(ns)
      } catch (e) {
        if (cancelled) return
        console.warn('[AMap] 加载失败，回退到 Mock 演示模式', e)
        setStatus('error')
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  return { status, amap }
}
