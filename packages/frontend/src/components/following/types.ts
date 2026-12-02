// Which institution a followed record belongs to. Omitted means 立法院.
export type FollowingInstitution = 'legislative' | 'local'

export type FollowingInfo = {
  id: string
  title: string
  description: string
  createdAt: string
  scope?: FollowingInstitution
  district?: string
  // Page the card opens.
  href: string
  // The following API does not provide these yet; cards hide them when absent.
  billCount?: number
  speechCount?: number
  latestDataDate?: string
}

export type FollowingPeople = {
  id: string
  type: 'legislator' | 'councilor'
  avatar: string
  party: string
  name: string
  description: string
  createdAt: string
  destrict?: string
  latestDate?: string
  // Page the card opens.
  href: string
}

export type FollowingArticle = {
  id: string
  type: 'speech' | 'bill'
  place: string
  title: string
  summary: string
  attendee: string[]
  date: string
  createdAt: string
  scope?: FollowingInstitution
  // Page the card opens.
  href: string
}
