import { useState } from 'react'
import useSWR from 'swr'
// constants
import {
  DEFAULT_FOLLOWING_SCOPE,
  type FollowingScope,
} from '@/components/following/constants'
// types
import type {
  FollowingArticle,
  FollowingInfo,
  FollowingPeople,
} from '@/components/following/types'

export const PAGE_SIZE = 10

type SectionItems = {
  combo: FollowingInfo
  topic: FollowingInfo
  people: FollowingPeople
  speech: FollowingArticle
  bill: FollowingArticle
  article: FollowingArticle
}
export type FollowingSection = keyof SectionItems

type SectionPage<T> = { items: T[]; total: number }

type SectionKey = [
  'following',
  FollowingSection,
  FollowingScope,
  number, // take
  number // skip
]

const fetchSection = async <T>([
  ,
  section,
  scope,
  take,
  skip,
]: SectionKey): Promise<SectionPage<T>> => {
  const params = new URLSearchParams({
    scope,
    take: String(take),
    skip: String(skip),
  })
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/following/section/${section}?${params}`
  )
  // Not signed in: nothing is followed.
  if (res.status === 401) return { items: [], total: 0 }
  if (!res.ok) throw new Error(`Failed to fetch following ${section}`)
  const json = await res.json()
  return json?.data ?? { items: [], total: 0 }
}

type Options = {
  scope?: FollowingScope
  page?: number
  pageSize: number
}

/** One page of a following section, paginated by the server. */
export const useFollowingSection = <S extends FollowingSection>(
  section: S,
  { scope = DEFAULT_FOLLOWING_SCOPE, page = 1, pageSize }: Options
) => {
  const key: SectionKey = [
    'following',
    section,
    scope,
    pageSize,
    (page - 1) * pageSize,
  ]
  const { data, isLoading, error } = useSWR(
    key,
    (swrKey: SectionKey) => fetchSection<SectionItems[S]>(swrKey),
    // Keep the current page on screen while the next one loads.
    { keepPreviousData: true }
  )
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    isLoading,
    error,
  }
}

/** State & data of a tab that lists one section page by page. */
export const useFollowingPage = <S extends FollowingSection>(section: S) => {
  const [scope, setScope] = useState<FollowingScope>(DEFAULT_FOLLOWING_SCOPE)
  const [page, setPage] = useState(1)
  const { items, total, isLoading, error } = useFollowingSection(section, {
    scope,
    page,
    pageSize: PAGE_SIZE,
  })
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  return {
    items,
    isLoading,
    error,
    scope,
    onScopeChange: (key: FollowingScope) => {
      setScope(key)
      setPage(1)
    },
    currentPage,
    totalPages,
    handleClickPrev: () => setPage(Math.max(1, currentPage - 1)),
    handleClickNext: () => setPage(Math.min(totalPages, currentPage + 1)),
  }
}
