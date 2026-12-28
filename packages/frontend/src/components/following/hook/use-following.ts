import { useEffect, useState } from 'react'
import useSWR from 'swr'
// services
import { useAuth } from '@/services/auth/auth-provider'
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

// `userId` tags the records with the member they were read for, so they are
// never shown to another account.
type SectionPage<T> = { items: T[]; total: number; userId?: string }

type SectionKey = [
  'following',
  FollowingSection,
  string | undefined, // member
  FollowingScope,
  number, // take
  number // skip
]

const fetchSection = async <T>([
  ,
  section,
  userId,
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
  if (res.status === 401) return { items: [], total: 0, userId }
  if (!res.ok) throw new Error(`Failed to fetch following ${section}`)
  const json = await res.json()
  return { ...(json?.data ?? { items: [], total: 0 }), userId }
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
  const { status, userId } = useAuth()
  const isAuthenticated = status === 'authenticated'
  // Records are only requested for a signed-in member, and the key carries the
  // member so another account never reads this one's cache.
  const key: SectionKey | null = isAuthenticated
    ? ['following', section, userId, scope, pageSize, (page - 1) * pageSize]
    : null
  const {
    data: swrData,
    isLoading: isFetching,
    isValidating,
    error,
  } = useSWR(
    key,
    (swrKey: SectionKey) => fetchSection<SectionItems[S]>(swrKey),
    // Keep the current page on screen while the next one loads.
    { keepPreviousData: true }
  )
  // Previous data may belong to an account that has since signed out or
  // switched, so it is only used for the current member.
  const data =
    isAuthenticated && swrData?.userId === userId ? swrData : undefined
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    isLoading:
      status === 'loading' ||
      (isAuthenticated && !data && !error) ||
      isFetching,
    isValidating,
    error,
  }
}

/** State & data of a tab that lists one section page by page. */
export const useFollowingPage = <S extends FollowingSection>(section: S) => {
  const [scope, setScope] = useState<FollowingScope>(DEFAULT_FOLLOWING_SCOPE)
  const [page, setPage] = useState(1)
  const { items, total, isLoading, isValidating, error } = useFollowingSection(
    section,
    {
      scope,
      page,
      pageSize: PAGE_SIZE,
    }
  )
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)

  // Records can disappear while the page is open (for example unfollowed in
  // another tab). Once a finished response shows the requested page no longer
  // exists, move the real page state back so the right offset is fetched.
  useEffect(() => {
    if (!isLoading && !isValidating && !error && page > totalPages) {
      setPage(totalPages)
    }
  }, [isLoading, isValidating, error, page, totalPages])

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
