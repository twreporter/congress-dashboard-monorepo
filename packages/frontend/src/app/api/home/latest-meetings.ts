import { cache } from 'react'
import type { City } from '@twreporter/congress-dashboard-shared/lib/constants/city'
import { fetchHomeData } from '@/app/api/home/fetch'
import { VALID_COUNCILS } from '@/constants/council'

type Meeting = { id: string; term: number }

export const fetchLatestMeetings = cache(async () => {
  const query = `
    query HomeLatestMeetings($where: CouncilMeetingWhereInput!) {
      legislativeMeetings(orderBy: [{ term: desc }], take: 1) {
        id
        term
      }
      councilMeetings(where: $where) {
        id
        city
        term
      }
    }
  `
  const { legislativeMeetings, councilMeetings } = await fetchHomeData<{
    legislativeMeetings: Meeting[]
    councilMeetings: (Meeting & { city: City })[]
  }>(query, { where: { city: { in: [...VALID_COUNCILS] } } })

  const councils = new Map<City, Meeting>()
  for (const meeting of councilMeetings ?? []) {
    const latest = councils.get(meeting.city)
    if (!latest || meeting.term > latest.term) {
      councils.set(meeting.city, meeting)
    }
  }
  return { legislative: legislativeMeetings?.[0], councils }
})
