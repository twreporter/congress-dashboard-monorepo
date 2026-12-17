// home page cache is on cloudflare
export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
// fetcher
import fetchEditorSelecteds from '@/fetchers/server/editor-pick'
import fetchRecentFocus from '@/app/api/home/recent-focus/query'
import fetchActivities from '@/app/api/home/activities/query'
import fetchUnitEntrance from '@/app/api/home/unit-entrance/query'
// components
import HomePage from '@/components/home'
// constants
import { InternalRoutes } from '@/constants/routes'
// type
import type { EditorSelect } from '@/types/editor-pick'
import type {
  HomePeople,
  HomeRecentFocus,
  HomeUnitEntrance,
} from '@/types/home'

// feature toggle (server runtime env), off unless explicitly set to 'true'
const isNewHomePageEnabled = () => process.env.NEW_HOME_PAGE === 'true'

export default async function Home() {
  if (!isNewHomePageEnabled()) {
    // temporary redirect so browsers won't cache it once the toggle is on
    redirect(InternalRoutes.Congress)
  }

  // a failed section should not break the whole page
  const safeFetch = async <T,>(fetcher: () => Promise<T>, fallback: T) => {
    try {
      return await fetcher()
    } catch (err) {
      console.error(err)
      return fallback
    }
  }

  const [selecteds, recentFocus, people, unitEntrance] = await Promise.all([
    safeFetch<EditorSelect[]>(fetchEditorSelecteds, []),
    safeFetch<HomeRecentFocus>(fetchRecentFocus, { congress: [], council: [] }),
    safeFetch<HomePeople[]>(fetchActivities, []),
    safeFetch<HomeUnitEntrance>(fetchUnitEntrance, { councils: [] }),
  ])

  return (
    <HomePage
      selecteds={selecteds}
      recentFocus={recentFocus}
      people={people}
      unitEntrance={unitEntrance}
    />
  )
}
