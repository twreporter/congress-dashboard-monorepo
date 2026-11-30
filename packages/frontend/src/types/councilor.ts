import type { KeystoneImage, RelatedLink } from '@/types/index'
import type { CouncilDistrict } from '@/types/council'
import type { MemberType } from '@twreporter/congress-dashboard-shared/lib/constants/council-member'

export type CouncilorMemberMeta = {
  councilor: {
    name: string
  }
}

export type CouncilorType = MemberType

export type CouncilorMemberData = {
  id: string
  type: CouncilorType
  constituency?: number
  administrativeDistrict?: string[]
  note?: string
  tooltip?: string
  proposalSuccessCount?: number
  speechCount: number
  relatedLink?: RelatedLink[]
  isActive: boolean
  councilor: {
    name: string
    image?: KeystoneImage
    imageLink?: string
    externalLink?: string
    meetingTermCount?: number
    meetingTermCountInfo?: string
  }
  party: {
    name: string
    image?: KeystoneImage
    imageLink?: string
  }
  councilMeeting: {
    id: number
    term: number
    city: string
  }
}

export type CouncilorForLawmaker = {
  slug: string
  name: string
  avatar: string
  city: CouncilDistrict
  type: CouncilorType
  constituency?: number
  administrativeDistrict: string[]
  note?: string
  tooltip?: string
  proposalSuccessCount: number
  speechCount: number
  relatedLink: RelatedLink[]
  externalLink?: string
  meetingTermCount: number
  meetingTermCountInfo: string
  isActive: boolean
  party: {
    name: string
    image: string
  }
  councilMeeting: {
    id: number
    term: number
    city: CouncilDistrict
  }
}

export type CouncilorWithCount = {
  slug: string
  name: string
  avatar: string
  count: number
}

export type CouncilorWithBillCount = CouncilorWithCount

export type CouncilorWithWorkCounts = Omit<CouncilorWithCount, 'count'> & {
  speechCount: number
  billCount: number
}
