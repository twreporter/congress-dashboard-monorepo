import { CITY_LABEL } from '@twreporter/congress-dashboard-shared/lib/constants/city'
import { getDistrictLabel } from '@twreporter/congress-dashboard-shared/lib/constants/city-district'
import {
  CONSTITUENCY_LABEL,
  MEMBER_TYPE_LABEL as LEGISLATOR_TYPE_LABEL,
  MemberType as LegislatorMemberType,
  type Constituency,
} from '@twreporter/congress-dashboard-shared/lib/constants/legislative-yuan-member'
import { getImageLink } from '@/fetchers/utils'
import { formatAdministrativeDistrict } from '@/utils/councilor'
import { InternalRoutes } from '@/constants/routes'
import { SelectedQuery } from '@/constants/following'
import { cmsGraphQL, getFollowingType, listFollowing } from './_lib'
import { getCombo, listComboFollowing } from './_combo'
// types
import type {
  FollowingArticle,
  FollowingInfo,
  FollowingInstitution,
  FollowingPeople,
} from '@/components/following/types'
import type { CouncilDistrict } from '@/types/council'

export type SectionName =
  | 'combo'
  | 'topic'
  | 'people'
  | 'speech'
  | 'bill'
  | 'article'
export type SectionScope = 'all' | FollowingInstitution

type SourceName =
  | 'topicLegislator'
  | 'councilTopicCouncilor'
  | 'topic'
  | 'councilTopic'
  | 'legislativeYuanMember'
  | 'councilMember'
  | 'speech'
  | 'councilSpeech'
  | 'councilBill'

type Where = Record<string, unknown>
type Row = { id: string; createdAt: string }
type Pagination = { take: number; skip: number }
type Source = {
  scope: FollowingInstitution
  list: (userId: string, pagination: Pagination) => Promise<Row[]>
  count: (userId: string) => Promise<number>
}

// ---------------------------------------------------------------------------
// Sources: one per following table
// ---------------------------------------------------------------------------

const countOf = async (list: string, whereInput: string, userId: string) => {
  const data = await cmsGraphQL<Record<string, number>>(
    `query FollowingCount($where: ${whereInput}!) {
      ${list}Count(where: $where)
    }`,
    { where: { member: { twreporterUserId: { equals: userId } } } }
  )
  return data[`${list}Count`] ?? 0
}

const typeSource = (
  name:
    | 'legislativeYuanMember'
    | 'councilMember'
    | 'speech'
    | 'councilSpeech'
    | 'councilBill',
  scope: FollowingInstitution
): Source => {
  const type = getFollowingType(name)
  if (!type) throw new Error(`Unknown following type ${name}`)
  return {
    scope,
    list: (userId, pagination) =>
      listFollowing(type, userId, pagination) as Promise<Row[]>,
    count: (userId) =>
      countOf(
        type.list,
        type.input.replace('CreateInput', 'WhereInput'),
        userId
      ),
  }
}

const comboSource = (
  name: 'topicLegislator' | 'councilTopicCouncilor' | 'topic' | 'councilTopic',
  scope: FollowingInstitution
): Source => {
  const combo = getCombo(name)
  if (!combo) throw new Error(`Unknown combo ${name}`)
  return {
    scope,
    list: (userId, pagination) =>
      listComboFollowing(combo, userId, pagination) as Promise<Row[]>,
    count: (userId) => countOf(combo.list, `${combo.prefix}WhereInput`, userId),
  }
}

const sources: Record<SourceName, Source> = {
  topicLegislator: comboSource('topicLegislator', 'legislative'),
  councilTopicCouncilor: comboSource('councilTopicCouncilor', 'local'),
  topic: comboSource('topic', 'legislative'),
  councilTopic: comboSource('councilTopic', 'local'),
  legislativeYuanMember: typeSource('legislativeYuanMember', 'legislative'),
  councilMember: typeSource('councilMember', 'local'),
  speech: typeSource('speech', 'legislative'),
  councilSpeech: typeSource('councilSpeech', 'local'),
  councilBill: typeSource('councilBill', 'local'),
}

const sections: Record<SectionName, SourceName[]> = {
  combo: ['topicLegislator', 'councilTopicCouncilor'],
  topic: ['topic', 'councilTopic'],
  people: ['legislativeYuanMember', 'councilMember'],
  speech: ['speech', 'councilSpeech'],
  bill: ['councilBill'],
  article: ['speech', 'councilSpeech', 'councilBill'],
}

export const isSectionName = (value: string): value is SectionName =>
  Object.prototype.hasOwnProperty.call(sections, value)

export const isSectionScope = (value: string): value is SectionScope =>
  value === 'all' || value === 'legislative' || value === 'local'

// ---------------------------------------------------------------------------
// Counts & latest dates of the data a following refers to
// ---------------------------------------------------------------------------

type Stat = {
  speechWhere?: Where
  councilSpeechWhere?: Where
  councilBillWhere?: Where
  // Only the latest date is needed, so the counts are skipped.
  latestOnly?: boolean
}
type StatResult = {
  speechCount?: number
  billCount?: number
  latestDate?: string
}

const statParts = [
  { key: 'speechWhere', plural: 'speeches', input: 'SpeechWhereInput' },
  {
    key: 'councilSpeechWhere',
    plural: 'councilSpeeches',
    input: 'CouncilSpeechWhereInput',
  },
  {
    key: 'councilBillWhere',
    plural: 'councilBills',
    input: 'CouncilBillWhereInput',
  },
] as const

// One CMS request answers every card of the page.
async function fetchStats(stats: Stat[]): Promise<StatResult[]> {
  const declarations: string[] = []
  const selections: string[] = []
  const variables: Record<string, Where> = {}

  stats.forEach((stat, index) => {
    statParts.forEach(({ key, plural, input }) => {
      const where = stat[key]
      if (!where) return
      const variable = `${key}${index}`
      variables[variable] = where
      declarations.push(`$${variable}: ${input}!`)
      if (!stat.latestOnly) {
        selections.push(`${variable}Count: ${plural}Count(where: $${variable})`)
      }
      selections.push(
        `${variable}Latest: ${plural}(where: $${variable}, orderBy: [{ date: desc }], take: 1) { date }`
      )
    })
  })
  if (selections.length === 0) return stats.map(() => ({}))

  const data = await cmsGraphQL<Record<string, unknown>>(
    `query FollowingStats(${declarations.join(', ')}) { ${selections.join(
      '\n'
    )} }`,
    variables
  )

  return stats.map((stat, index) => {
    const result: StatResult = {}
    const dates: string[] = []
    statParts.forEach(({ key }) => {
      if (!stat[key]) return
      const variable = `${key}${index}`
      const count = data[`${variable}Count`] as number | undefined
      const latest = data[`${variable}Latest`] as
        | { date?: string }[]
        | undefined
      if (count !== undefined) {
        if (key === 'councilBillWhere') result.billCount = count
        else result.speechCount = (result.speechCount ?? 0) + count
      }
      if (latest?.[0]?.date) dates.push(latest[0].date)
    })
    if (dates.length > 0) result.latestDate = dates.sort().reverse()[0]
    return result
  })
}

// ---------------------------------------------------------------------------
// Raw CMS shapes
// ---------------------------------------------------------------------------

type Image = Parameters<typeof getImageLink>[0]
type Term = { term: number }
type CouncilMeeting = { id: string; term: number; city: string }
type SessionScoped = {
  allSessions?: boolean | null
  sessions?: { id: string; term: number }[]
}
type Person = Image & { name: string; slug: string }

type TopicLegislatorRow = Row &
  SessionScoped & {
    source?: string | null
    topic: { title: string; slug: string }
    legislator: Person
    legislativeMeeting: Term
  }
type CouncilTopicCouncilorRow = Row & {
  source?: string | null
  councilTopic: { title: string; slug: string }
  councilor: Person
  councilMeeting: CouncilMeeting
}
type TopicRow = Row &
  SessionScoped & {
    topic: { title: string; slug: string }
    legislativeMeeting: Term
  }
type CouncilTopicRow = Row & {
  councilTopic: { title: string; slug: string }
  councilMeeting: CouncilMeeting
}
type LegislatorRow = Row &
  SessionScoped & {
    legislativeYuanMember: {
      id: string
      type: keyof typeof LEGISLATOR_TYPE_LABEL
      constituency?: string | null
      legislativeMeeting: Term
      legislator: Person
      party: Image
    }
  }
type CouncilMemberRow = Row & {
  councilMember: {
    id: string
    type: string
    city: string
    administrativeDistrict?: string[] | null
    councilMeeting: Term
    councilor: Person
    party: Image
  }
}
type SpeechRow = Row & {
  speech: {
    slug: string
    title: string
    date?: string | null
    summaryFallback?: string | null
    legislativeYuanMember?: { legislator?: { name: string } | null } | null
  }
}
type CouncilArticle = {
  slug: string
  title: string
  date?: string | null
  summaryFallback?: string | null
  councilMeeting: { city: string }
  councilMember?: { councilor?: { name: string } | null }[]
}
type CouncilSpeechRow = Row & { councilSpeech: CouncilArticle }
type CouncilBillRow = Row & { councilBill: CouncilArticle }

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

const cityLabel = (city: string) =>
  CITY_LABEL[city as keyof typeof CITY_LABEL] ?? city

const formatSessions = ({ allSessions, sessions }: SessionScoped) => {
  const terms = (sessions ?? []).map(({ term }) => term).sort((a, b) => a - b)
  if (allSessions !== false || terms.length === 0) return '全部會期'
  const isContinuous = terms.every(
    (term, index) => index === 0 || term === terms[index - 1] + 1
  )
  return isContinuous && terms.length > 1
    ? `第 ${terms[0]}-${terms[terms.length - 1]} 會期`
    : `第 ${terms.join('、')} 會期`
}

const formatDate = (date?: string | null) => {
  if (!date) return undefined
  const [year, month, day] = date.split('-').map(Number)
  return year && month && day ? `${year}/${month}/${day}` : date
}

const names = (list: ({ name?: string } | null | undefined)[]) =>
  list.map((item) => item?.name).filter((name): name is string => Boolean(name))

// ---------------------------------------------------------------------------
// Links to the page a following refers to
// ---------------------------------------------------------------------------

const segment = (slug: string) => encodeURIComponent(slug)

// 立法院 pages show one term, optionally narrowed down to some sessions. A
// follow of all sessions carries no session filter. `selected` names the tab
// to open on.
const legislativeHref = (
  path: string,
  term: number,
  { allSessions, sessions }: SessionScoped,
  selected?: Record<string, string>
) => {
  const params = new URLSearchParams({ meetingTerm: String(term) })
  const sessionTerms = (sessions ?? [])
    .map((session) => session.term)
    .sort((a, b) => a - b)
  if (allSessions === false && sessionTerms.length > 0) {
    params.set('sessionTerm', JSON.stringify(sessionTerms))
  }
  Object.entries(selected ?? {}).forEach(([key, value]) =>
    params.set(key, value)
  )
  return `${path}?${params}`
}

const legislatorHref = (
  slug: string,
  term: number,
  scope: SessionScoped,
  topicSlug?: string
) =>
  legislativeHref(
    `${InternalRoutes.Legislator}/${segment(slug)}`,
    term,
    scope,
    topicSlug ? { [SelectedQuery.Topic]: topicSlug } : undefined
  )

const topicHref = (
  slug: string,
  term: number,
  scope: SessionScoped,
  legislatorSlug?: string
) =>
  legislativeHref(
    `${InternalRoutes.Topic}/${segment(slug)}`,
    term,
    scope,
    legislatorSlug ? { [SelectedQuery.Legislator]: legislatorSlug } : undefined
  )

const withSelected = (path: string, key: string, slug?: string) =>
  slug ? `${path}?${new URLSearchParams({ [key]: slug })}` : path

const councilorHref = (city: string, slug: string, topicSlug?: string) =>
  withSelected(
    `${InternalRoutes.Councilor(segment(city))}/${segment(slug)}`,
    SelectedQuery.Topic,
    topicSlug
  )

const councilTopicHref = (city: string, slug: string, councilorSlug?: string) =>
  withSelected(
    `${InternalRoutes.CouncilTopic(segment(city))}/${segment(slug)}`,
    SelectedQuery.Councilor,
    councilorSlug
  )

// ---------------------------------------------------------------------------
// Row -> stat query & UI model
// ---------------------------------------------------------------------------

const legislativeScope = (row: SessionScoped): Where =>
  row.allSessions === false
    ? {
        legislativeMeetingSession: {
          id: { in: (row.sessions ?? []).map(({ id }) => id) },
        },
      }
    : {}

const councilWhere = (
  row: CouncilTopicRow | CouncilTopicCouncilorRow,
  councilorSlug?: string
): Where => ({
  topic: { some: { slug: { equals: row.councilTopic.slug } } },
  councilMeeting: { id: { equals: row.councilMeeting.id } },
  ...(councilorSlug
    ? {
        councilMember: {
          some: { councilor: { slug: { equals: councilorSlug } } },
        },
      }
    : {}),
})

const statOf = (name: SourceName, row: Row): Stat => {
  switch (name) {
    case 'topicLegislator': {
      const { topic, legislator, legislativeMeeting } =
        row as TopicLegislatorRow
      return {
        speechWhere: {
          topics: { some: { slug: { equals: topic.slug } } },
          legislativeYuanMember: {
            legislator: { slug: { equals: legislator.slug } },
          },
          legislativeMeeting: { term: { equals: legislativeMeeting.term } },
          ...legislativeScope(row as TopicLegislatorRow),
        },
      }
    }
    case 'topic': {
      const { topic, legislativeMeeting } = row as TopicRow
      return {
        speechWhere: {
          topics: { some: { slug: { equals: topic.slug } } },
          legislativeMeeting: { term: { equals: legislativeMeeting.term } },
          ...legislativeScope(row as TopicRow),
        },
      }
    }
    case 'councilTopicCouncilor': {
      const where = councilWhere(
        row as CouncilTopicCouncilorRow,
        (row as CouncilTopicCouncilorRow).councilor.slug
      )
      return { councilSpeechWhere: where, councilBillWhere: where }
    }
    case 'councilTopic': {
      const where = councilWhere(row as CouncilTopicRow)
      return { councilSpeechWhere: where, councilBillWhere: where }
    }
    case 'legislativeYuanMember':
      return {
        latestOnly: true,
        speechWhere: {
          legislativeYuanMember: {
            id: { equals: (row as LegislatorRow).legislativeYuanMember.id },
          },
          // The link restores only the saved sessions, so the latest date must
          // describe the same data.
          ...legislativeScope(row as LegislatorRow),
        },
      }
    case 'councilMember':
      return {
        latestOnly: true,
        councilSpeechWhere: {
          councilMember: {
            some: {
              id: { equals: (row as CouncilMemberRow).councilMember.id },
            },
          },
        },
      }
    default:
      return {}
  }
}

const toInfo = (
  name: SourceName,
  row: Row,
  { speechCount, billCount, latestDate }: StatResult
): FollowingInfo => {
  const stats = {
    speechCount,
    billCount,
    latestDataDate: formatDate(latestDate),
  }
  switch (name) {
    case 'topicLegislator': {
      const r = row as TopicLegislatorRow
      return {
        id: `topicLegislator-${r.id}`,
        title: `${r.legislator.name} ✕ ${r.topic.title}`,
        description: `第 ${r.legislativeMeeting.term} 屆｜${formatSessions(r)}`,
        createdAt: r.createdAt,
        // The pair opens on the page it was followed from.
        href:
          r.source === 'legislator'
            ? legislatorHref(
                r.legislator.slug,
                r.legislativeMeeting.term,
                r,
                r.topic.slug
              )
            : topicHref(
                r.topic.slug,
                r.legislativeMeeting.term,
                r,
                r.legislator.slug
              ),
        ...stats,
      }
    }
    case 'topic': {
      const r = row as TopicRow
      return {
        id: `topic-${r.id}`,
        title: r.topic.title,
        description: `第 ${r.legislativeMeeting.term} 屆｜${formatSessions(r)}`,
        createdAt: r.createdAt,
        href: topicHref(r.topic.slug, r.legislativeMeeting.term, r),
        ...stats,
      }
    }
    case 'councilTopicCouncilor': {
      const r = row as CouncilTopicCouncilorRow
      return {
        id: `councilTopicCouncilor-${r.id}`,
        title: `${r.councilor.name} ✕ ${r.councilTopic.title}`,
        description: `第 ${r.councilMeeting.term} 屆`,
        createdAt: r.createdAt,
        scope: 'local',
        district: cityLabel(r.councilMeeting.city),
        href:
          r.source === 'councilor'
            ? councilorHref(
                r.councilMeeting.city,
                r.councilor.slug,
                r.councilTopic.slug
              )
            : councilTopicHref(
                r.councilMeeting.city,
                r.councilTopic.slug,
                r.councilor.slug
              ),
        ...stats,
      }
    }
    default: {
      const r = row as CouncilTopicRow
      return {
        id: `councilTopic-${r.id}`,
        title: r.councilTopic.title,
        description: `第 ${r.councilMeeting.term} 屆`,
        createdAt: r.createdAt,
        scope: 'local',
        district: cityLabel(r.councilMeeting.city),
        href: councilTopicHref(r.councilMeeting.city, r.councilTopic.slug),
        ...stats,
      }
    }
  }
}

const toPeople = (
  name: SourceName,
  row: Row,
  { latestDate }: StatResult
): FollowingPeople => {
  if (name === 'legislativeYuanMember') {
    const {
      id,
      createdAt,
      legislativeYuanMember: member,
    } = row as LegislatorRow
    return {
      id: `legislator-${id}`,
      type: 'legislator',
      href: legislatorHref(
        member.legislator.slug,
        member.legislativeMeeting.term,
        row as LegislatorRow
      ),
      avatar: getImageLink(member.legislator),
      party: getImageLink(member.party),
      name: member.legislator.name,
      description: `第 ${member.legislativeMeeting.term} 屆｜${
        member.type === LegislatorMemberType.Constituency
          ? CONSTITUENCY_LABEL[member.constituency as Constituency] ?? ''
          : LEGISLATOR_TYPE_LABEL[member.type]
      }`,
      createdAt,
      latestDate: formatDate(latestDate),
    }
  }
  const { id, createdAt, councilMember: member } = row as CouncilMemberRow
  return {
    id: `councilor-${id}`,
    type: 'councilor',
    href: councilorHref(member.city, member.councilor.slug),
    avatar: getImageLink(member.councilor),
    party: getImageLink(member.party),
    name: member.councilor.name,
    description: `第 ${
      member.councilMeeting.term
    } 屆｜${formatAdministrativeDistrict({
      city: member.city as CouncilDistrict,
      administrativeDistrict: (member.administrativeDistrict ?? [])
        .map((district) =>
          getDistrictLabel(member.city as CouncilDistrict, district)
        )
        // Omit district codes that have no corresponding label.
        .filter((label): label is string => Boolean(label)),
      memberType: member.type,
    })}`,
    createdAt,
    destrict: cityLabel(member.city),
    latestDate: formatDate(latestDate),
  }
}

const toArticle = (name: SourceName, row: Row): FollowingArticle => {
  if (name === 'speech') {
    const { id, createdAt, speech } = row as SpeechRow
    return {
      id: `speech-${id}`,
      type: 'speech',
      href: `${InternalRoutes.Speech}/${segment(speech.slug)}`,
      place: '立法院',
      title: speech.title,
      summary: speech.summaryFallback ?? '',
      attendee: names([speech.legislativeYuanMember?.legislator]),
      date: formatDate(speech.date) ?? '',
      createdAt,
    }
  }
  const isBill = name === 'councilBill'
  const { id, createdAt } = row
  const article = isBill
    ? (row as CouncilBillRow).councilBill
    : (row as CouncilSpeechRow).councilSpeech
  return {
    id: `${name}-${id}`,
    type: isBill ? 'bill' : 'speech',
    href: `${
      isBill ? InternalRoutes.Bill : InternalRoutes.CouncilSpeech
    }/${segment(article.slug)}`,
    place: `${cityLabel(article.councilMeeting.city)}議會`,
    title: article.title,
    summary: article.summaryFallback ?? '',
    attendee: names((article.councilMember ?? []).map((m) => m?.councilor)),
    date: formatDate(article.date) ?? '',
    createdAt,
    scope: 'local',
  }
}

// ---------------------------------------------------------------------------
// Listing
// ---------------------------------------------------------------------------

type Tagged = { name: SourceName; row: Row }

const byCreatedAtDesc = (a: Tagged, b: Tagged) =>
  b.row.createdAt.localeCompare(a.row.createdAt)

/**
 * Lists one page of a section. A section can span several tables (立法院 and
 * 議會), so with more than one source the newest `skip + take` rows of each are
 * merged and sliced. With one source the CMS paginates by itself.
 */
export async function listSection(
  section: SectionName,
  userId: string,
  scope: SectionScope,
  { take, skip }: Pagination
) {
  const active = sections[section].filter(
    (name) => scope === 'all' || sources[name].scope === scope
  )
  const single = active.length === 1

  const [lists, totals] = await Promise.all([
    Promise.all(
      active.map(async (name): Promise<Tagged[]> => {
        const rows = await sources[name].list(
          userId,
          single ? { take, skip } : { take: skip + take, skip: 0 }
        )
        return rows.map((row) => ({ name, row }))
      })
    ),
    Promise.all(active.map((name) => sources[name].count(userId))),
  ])
  const page = single
    ? lists[0]
    : lists
        .flat()
        .sort(byCreatedAtDesc)
        .slice(skip, skip + take)
  const total = totals.reduce((sum, count) => sum + count, 0)

  if (section === 'combo' || section === 'topic') {
    const stats = await fetchStats(
      page.map(({ name, row }) => statOf(name, row))
    )
    return {
      total,
      items: page.map(({ name, row }, index) =>
        toInfo(name, row, stats[index])
      ),
    }
  }
  if (section === 'people') {
    const stats = await fetchStats(
      page.map(({ name, row }) => statOf(name, row))
    )
    return {
      total,
      items: page.map(({ name, row }, index) =>
        toPeople(name, row, stats[index])
      ),
    }
  }
  return { total, items: page.map(({ name, row }) => toArticle(name, row)) }
}
