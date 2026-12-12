import { useEffect, useState } from 'react'
import { getListMusics } from '@/core/list'

/**
 * 读取歌单内歌曲的专辑封面，用于生成组合封面。
 * 只做展示，不写回歌单数据。
 */
export const useListCovers = (listIds: string[], tick?: number) => {
  const [covers, setCovers] = useState<Record<string, string[]>>({})
  const key = listIds.join('|')

  useEffect(() => {
    let cancelled = false
    const ids = key ? key.split('|') : []
    if (!ids.length) {
      setCovers({})
      return
    }
    void Promise.all(ids.map(async(id): Promise<[string, string[]]> => {
      try {
        const musics = await getListMusics(id)
        const pics = musics
          .map(m => m.meta?.picUrl)
          .filter((url): url is string => !!url)
          .slice(0, 4)
        return [id, pics]
      } catch {
        return [id, []]
      }
    })).then(result => {
      if (cancelled) return
      const next: Record<string, string[]> = {}
      for (const [id, pics] of result) next[id] = pics
      setCovers(next)
    })
    return () => {
      cancelled = true
    }
  }, [key, tick])

  return covers
}
