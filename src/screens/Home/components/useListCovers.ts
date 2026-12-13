import { useEffect, useState } from 'react'
import { getListMusics } from '@/core/list'
import { getListDetail } from '@/core/songlist'

interface ListCoverSource {
  id: string
  source?: LX.OnlineSource
  sourceListId?: string
}

/**
 * 读取歌单封面。
 *
 * - 收藏/同步自在线歌单：优先使用原歌单封面；
 * - 普通自建歌单：使用歌单内歌曲的专辑封面组合（最多 4 张）。
 * 只做展示，不写回歌单数据。
 */
export const useListCovers = (lists: ListCoverSource[], tick?: number) => {
  const [covers, setCovers] = useState<Record<string, string[]>>({})
  const key = lists.map(list => `${list.id}:${list.source ?? ''}:${list.sourceListId ?? ''}`).join('|')

  useEffect(() => {
    let cancelled = false
    if (!lists.length) {
      setCovers({})
      return
    }
    void Promise.all(lists.map(async(list): Promise<[string, string[]]> => {
      // 优先取在线歌单自己的封面
      if (list.source && list.sourceListId) {
        try {
          const detail = await getListDetail(list.sourceListId, list.source, 1)
          const img = detail.info?.img
          if (img) return [list.id, [img]]
        } catch {}
      }
      try {
        const musics = await getListMusics(list.id)
        const pics = musics
          .map(m => m.meta?.picUrl)
          .filter((url): url is string => !!url)
          .slice(0, 4)
        return [list.id, pics]
      } catch {
        return [list.id, []]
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick])

  return covers
}
