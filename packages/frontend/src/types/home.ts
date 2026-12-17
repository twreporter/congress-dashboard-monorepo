import type { CouncilDistrict } from '@/types/council'

/* recent focus */
export type HomeChartDataPoint = {
  term: string
  count: number
}

export type HomeCongressTopic = {
  slug: string
  title: string
  // speech count & legislator count in the latest session
  speechCount: number
  legislatorCount: number
  // speech count of the latest session minus that of the previous session
  increase: number
  // speech count of the latest 5 sessions, ordered from oldest to latest
  chartData: HomeChartDataPoint[]
}

export type HomeCouncilTopic = {
  slug: string
  title: string
  city: CouncilDistrict
  speechCount: number
  billCount: number
  councilorCount: number
}

export type HomeRecentFocus = {
  congress: HomeCongressTopic[]
  council: HomeCouncilTopic[]
}

/* activities */
export type HomePeople = {
  id: string
  type: 'legislator' | 'councilor'
  avatar: string
  party: string
  name: string
  description: string
  latestDate?: string
  // city label of the councilor, e.g. 台北市
  destrict?: string
  // page the card opens
  href: string
}

/* unit entrance */
export type HomeCouncilEntrance = {
  city: string
  term: number
  link: string
  isExternal: boolean
}

export type HomeUnitEntrance = {
  legislativeTerm?: number
  councils: HomeCouncilEntrance[]
}
