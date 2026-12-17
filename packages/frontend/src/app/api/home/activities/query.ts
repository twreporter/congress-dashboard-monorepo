import keystoneFetch from '@/app/api/_graphql/keystone'
// @twreporter
import { CITY_LABEL } from '@twreporter/congress-dashboard-shared/lib/constants/city'
import { getDistrictLabel } from '@twreporter/congress-dashboard-shared/lib/constants/city-district'
import {
  CONSTITUENCY_LABEL,
  MEMBER_TYPE_LABEL as LEGISLATOR_TYPE_LABEL,
  MemberType as LegislatorMemberType,
  type Constituency,
} from '@twreporter/congress-dashboard-shared/lib/constants/legislative-yuan-member'
// utils
import { getImageLink } from '@/fetchers/utils'
import { formatAdministrativeDistrict } from '@/utils/councilor'
// constants
import { InternalRoutes } from '@/constants/routes'
import { VALID_COUNCILS } from '@/constants/council'
// type
import type { HomePeople } from '@/types/home'
import type { CouncilDistrict } from '@/types/council'
import type { KeystoneImage } from '@/types'

// party slugs which own a fixed quota, everyone else (including independents
// & members without a party) shares the `other` quota
const PARTY_GROUP = {
  kmt: 'kmt',
  dpp: 'dpp',
  other: 'other',
} as const
type PartyGroup = (typeof PARTY_GROUP)[keyof typeof PARTY_GROUP]
// number of people shown for each party group
const PARTY_GROUP_QUOTA: Record<PartyGroup, number> = {
  kmt: 4,
  dpp: 4,
  other: 2,
}

type Image = { imageLink?: string; image?: KeystoneImage }
type Person = Image & { name: string; slug: string }

type LegislativeYuanMemberFromRes = {
  id: string
  type: keyof typeof LEGISLATOR_TYPE_LABEL
  constituency?: string
  legislativeMeeting: { term: number }
  legislator: Person
  party?: Image
}

type CouncilMemberFromRes = {
  id: string
  type: string
  city: CouncilDistrict
  administrativeDistrict?: string[]
  councilMeeting: { term: number }
  councilor: Person
  party?: Image
}

const imageFields = `imageLink image { imageFile { url } }`

const formatDate = (date?: string) => {
  if (!date) {
    return undefined
  }
  const [year, month, day] = date.split('-').map(Number)
  return year && month && day ? `${year}/${month}/${day}` : date
}

const segment = (value: string) => encodeURIComponent(value)

const toLegislator = (
  member: LegislativeYuanMemberFromRes,
  latestDate?: string
): HomePeople => ({
  id: `legislator-${member.id}`,
  type: 'legislator',
  href: `${InternalRoutes.Legislator}/${segment(
    member.legislator.slug
  )}?meetingTerm=${member.legislativeMeeting.term}`,
  avatar: getImageLink(member.legislator),
  party: getImageLink(member.party ?? {}),
  name: member.legislator.name,
  description: `第 ${member.legislativeMeeting.term} 屆｜${
    member.type === LegislatorMemberType.Constituency
      ? CONSTITUENCY_LABEL[member.constituency as Constituency] ?? ''
      : LEGISLATOR_TYPE_LABEL[member.type]
  }`,
  latestDate: formatDate(latestDate),
})

const toCouncilor = (
  member: CouncilMemberFromRes,
  latestDate?: string
): HomePeople => ({
  id: `councilor-${member.id}`,
  type: 'councilor',
  href: `${InternalRoutes.Councilor(segment(member.city))}/${segment(
    member.councilor.slug
  )}`,
  avatar: getImageLink(member.councilor),
  party: getImageLink(member.party ?? {}),
  name: member.councilor.name,
  description: `第 ${
    member.councilMeeting.term
  } 屆｜${formatAdministrativeDistrict({
    city: member.city,
    administrativeDistrict: (member.administrativeDistrict ?? [])
      .map((district) => getDistrictLabel(member.city, district))
      // Omit district codes that have no corresponding label.
      .filter((label): label is string => Boolean(label)),
    memberType: member.type,
  })}`,
  destrict: CITY_LABEL[member.city],
  latestDate: formatDate(latestDate),
})

type Candidate = {
  type: HomePeople['type']
  id: string
  group: PartyGroup
}

const getPartyGroup = (slug?: string): PartyGroup =>
  slug === PARTY_GROUP.kmt || slug === PARTY_GROUP.dpp
    ? slug
    : PARTY_GROUP.other

// Fisher-Yates shuffle, returns a new array
const shuffle = <T>(list: T[]): T[] => {
  const result = [...list]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

const throwIfErrors = (errors?: { message: string }[]) => {
  if (errors?.length) {
    throw new Error(errors.map(({ message }) => message).join('; '))
  }
}

/**
 * fetch the current members of the latest term, of the legislative yuan and of
 * every council, who have at least one speech
 */
const fetchCandidates = async (): Promise<Candidate[]> => {
  const meetingsQuery = `
    query HomeLatestMeetings($where: CouncilMeetingWhereInput!) {
      legislativeMeetings(orderBy: [{ term: desc }], take: 1) {
        id
      }
      councilMeetings(where: $where) {
        id
        city
        term
      }
    }
  `
  const meetings = await keystoneFetch<{
    legislativeMeetings: { id: string }[]
    councilMeetings: { id: string; city: string; term: number }[]
  }>(
    JSON.stringify({
      query: meetingsQuery,
      variables: { where: { city: { in: [...VALID_COUNCILS] } } },
    }),
    false
  )
  throwIfErrors(meetings.errors)
  const latestCouncilMeetings = new Map<string, { id: string; term: number }>()
  for (const meeting of meetings.data?.councilMeetings || []) {
    const latest = latestCouncilMeetings.get(meeting.city)
    if (!latest || meeting.term > latest.term) {
      latestCouncilMeetings.set(meeting.city, meeting)
    }
  }

  const candidatesQuery = `
    query HomeCandidates($legislatorWhere: LegislativeYuanMemberWhereInput!, $councilorWhere: CouncilMemberWhereInput!) {
      legislativeYuanMembers(where: $legislatorWhere) {
        id
        party { slug }
      }
      councilMembers(where: $councilorWhere) {
        id
        party { slug }
      }
    }
  `
  const variables = {
    legislatorWhere: {
      legislativeMeeting: {
        id: {
          in: (meetings.data?.legislativeMeetings || []).map(({ id }) => id),
        },
      },
      isActive: { equals: true },
      speeches: { some: {} },
    },
    councilorWhere: {
      councilMeeting: {
        id: { in: Array.from(latestCouncilMeetings.values(), ({ id }) => id) },
      },
      isActive: { equals: true },
      speech: { some: {} },
    },
  }
  type MemberWithParty = { id: string; party?: { slug?: string } }
  const data = await keystoneFetch<{
    legislativeYuanMembers: MemberWithParty[]
    councilMembers: MemberWithParty[]
  }>(JSON.stringify({ query: candidatesQuery, variables }), false)
  throwIfErrors(data.errors)

  const toCandidates = (
    members: MemberWithParty[] | undefined,
    type: Candidate['type']
  ): Candidate[] =>
    (members || []).map(({ id, party }) => ({
      type,
      id,
      group: getPartyGroup(party?.slug),
    }))
  return [
    ...toCandidates(data.data?.legislativeYuanMembers, 'legislator'),
    ...toCandidates(data.data?.councilMembers, 'councilor'),
  ]
}

/**
 * randomly pick the quota of every party group
 */
const pickCandidates = (candidates: Candidate[]): Candidate[] =>
  (Object.keys(PARTY_GROUP_QUOTA) as PartyGroup[]).flatMap((group) =>
    shuffle(candidates.filter((candidate) => candidate.group === group)).slice(
      0,
      PARTY_GROUP_QUOTA[group]
    )
  )

/**
 * fetch the info & the date of the latest speech of the picked members
 */
const fetchPeople = async (picked: Candidate[]): Promise<HomePeople[]> => {
  const legislatorIds = picked
    .filter(({ type }) => type === 'legislator')
    .map(({ id }) => id)
  const councilorIds = picked
    .filter(({ type }) => type === 'councilor')
    .map(({ id }) => id)

  const declarations = ['$legislatorIds: [ID!]!', '$councilorIds: [ID!]!']
  const selections = [
    `
      legislativeYuanMembers(where: { id: { in: $legislatorIds } }) {
        id
        type
        constituency
        legislativeMeeting { term }
        legislator { name slug ${imageFields} }
        party { ${imageFields} }
      }
      councilMembers(where: { id: { in: $councilorIds } }) {
        id
        type
        city
        administrativeDistrict
        councilMeeting { term }
        councilor { name slug ${imageFields} }
        party { ${imageFields} }
      }`,
  ]
  const variables: Record<string, unknown> = { legislatorIds, councilorIds }
  legislatorIds.forEach((id, index) => {
    declarations.push(`$legislatorWhere${index}: SpeechWhereInput!`)
    selections.push(
      `legislatorDate${index}: speeches(where: $legislatorWhere${index}, orderBy: [{ date: desc }], take: 1) { date }`
    )
    variables[`legislatorWhere${index}`] = {
      legislativeYuanMember: { id: { equals: id } },
    }
  })
  councilorIds.forEach((id, index) => {
    declarations.push(`$councilorWhere${index}: CouncilSpeechWhereInput!`)
    selections.push(
      `councilorDate${index}: councilSpeeches(where: $councilorWhere${index}, orderBy: [{ date: desc }], take: 1) { date }`
    )
    variables[`councilorWhere${index}`] = {
      councilMember: { some: { id: { equals: id } } },
    }
  })

  const query = `
    query HomeActivityPeople(${declarations.join(', ')}) {
      ${selections.join('\n')}
    }
  `
  const data = await keystoneFetch<
    {
      legislativeYuanMembers: LegislativeYuanMemberFromRes[]
      councilMembers: CouncilMemberFromRes[]
    } & Record<string, { date?: string }[]>
  >(JSON.stringify({ query, variables }), false)
  throwIfErrors(data.errors)

  const latestDateOf = (key: string) => data.data?.[key]?.[0]?.date
  const legislators = legislatorIds.flatMap((id, index) => {
    const member = data.data?.legislativeYuanMembers?.find(
      (item) => item.id === id
    )
    return member
      ? [toLegislator(member, latestDateOf(`legislatorDate${index}`))]
      : []
  })
  const councilors = councilorIds.flatMap((id, index) => {
    const member = data.data?.councilMembers?.find((item) => item.id === id)
    return member
      ? [toCouncilor(member, latestDateOf(`councilorDate${index}`))]
      : []
  })
  return [...legislators, ...councilors]
}

/**
 * randomly pick legislators & councilors by party group, 4 from KMT, 4 from DPP
 * and 2 from the other parties
 */
const fetchActivities = async (): Promise<HomePeople[]> => {
  const candidates = await fetchCandidates()
  const picked = pickCandidates(candidates)
  if (picked.length === 0) {
    return []
  }
  return shuffle(await fetchPeople(picked))
}

export default fetchActivities
