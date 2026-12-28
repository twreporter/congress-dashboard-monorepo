// home page cache is on cloudflare
export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
// fetcher
import fetchEditorSelecteds from '@/fetchers/server/editor-pick'
import fetchRecentFocus from '@/app/api/home/recent-focus/query'
import fetchActivities from '@/app/api/home/activities/query'
import fetchUnitEntrance, {
  externalCouncils,
} from '@/app/api/home/unit-entrance/query'
import logger from '@/utils/logger'
// components
import HomePage from '@/components/home'
// constants
import { InternalRoutes } from '@/constants/routes'

// feature toggle (server runtime env), off unless explicitly set to 'true'
const isNewHomePageEnabled = () => process.env.NEW_HOME_PAGE === 'true'

async function safeFetch<T>(
  fetcher: () => Promise<T>,
  fallback: T
): Promise<T> {
  try {
    return await fetcher()
  } catch (err) {
    logger.error({ errMsg: err }, `Homepage: ${fetcher.name} failed`)
    return fallback
  }
}

export default async function Home() {
  if (!isNewHomePageEnabled()) {
    // temporary redirect so browsers won't cache it once the toggle is on
    redirect(InternalRoutes.Congress)
  }

  const [selecteds, recentFocus, people, unitEntrance] = await Promise.all([
    safeFetch(fetchEditorSelecteds, []),
    safeFetch(fetchRecentFocus, {
      data: { congress: [], council: [] },
      partial: true,
    }),
    safeFetch(fetchActivities, []),
    safeFetch(fetchUnitEntrance, { councils: externalCouncils }),
  ])

  return (
    <HomePage
      selecteds={selecteds}
      recentFocus={recentFocus.data}
      people={people}
      unitEntrance={unitEntrance}
    />
  )
}
