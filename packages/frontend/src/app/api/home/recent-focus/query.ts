import keystoneFetch from '@/app/api/_graphql/keystone'
// util
import logger from '@/utils/logger'
// constants
import { VALID_COUNCILS } from '@/constants/council'
// type
import type {
  HomeChartDataPoint,
  HomeCongressTopic,
  HomeCouncilTopic,
  HomeRecentFocus,
} from '@/types/home'

// number of hot topics shown in the congress section
const CONGRESS_TOPIC_COUNT = 6
// number of sessions drawn in the chart of each topic
const CHART_SESSION_COUNT = 5
// topics are compared between sessions, so every topic of a session is needed
const ALL_TOPICS_TAKE = 1000

type SessionFromRes = {
  id: string
  term: number
  legislativeMeeting: {
    id: string
    term: number
  }
}

type TopicFromRes = {
  slug: string
  title: string
  speechCount: number
  legislatorCount: number
}

const throwIfErrors = (errors?: { message: string }[]) => {
  if (errors?.length) {
    throw new Error(errors.map(({ message }) => message).join('; '))
  }
}

/**
 * fetch the latest sessions which have started, ordered from oldest to latest.
 * If the latest meeting has fewer sessions than needed, the sessions of the
 * previous meeting fill the rest.
 */
const fetchRecentSessions = async (): Promise<SessionFromRes[]> => {
  const today = new Date().toISOString().slice(0, 10)
  const query = `
    query HomeRecentSessions($where: LegislativeMeetingSessionWhereInput!, $take: Int) {
      legislativeMeetingSessions(where: $where, orderBy: [{ startTime: desc }], take: $take) {
        id
        term
        legislativeMeeting {
          id
          term
        }
      }
    }
  `
  const variables = {
    where: { startTime: { lte: today } },
    take: CHART_SESSION_COUNT,
  }
  const data = await keystoneFetch<{
    legislativeMeetingSessions: SessionFromRes[]
  }>(JSON.stringify({ query, variables }), false)
  throwIfErrors(data.errors)
  return (data.data?.legislativeMeetingSessions || []).reverse()
}

/**
 * fetch every topic discussed in the given session, with its speech count and
 * legislator count in that session
 */
const fetchTopicsOfSessions = async (
  sessions: SessionFromRes[]
): Promise<TopicFromRes[][]> => {
  const declarations: string[] = []
  const selections: string[] = []
  const variables: Record<string, number | number[]> = {}
  sessions.forEach((session, index) => {
    declarations.push(`$meetingId${index}: Int!`, `$sessionIds${index}: [Int]`)
    selections.push(`
      topics${index}: topicsOrderBySpeechCount(meetingId: $meetingId${index}, sessionIds: $sessionIds${index}, take: ${ALL_TOPICS_TAKE}) {
        slug
        title
        speechCount
        legislatorCount
      }`)
    variables[`meetingId${index}`] = Number(session.legislativeMeeting.id)
    variables[`sessionIds${index}`] = [Number(session.id)]
  })
  const query = `
    query HomeTopicsOfSessions(${declarations.join(', ')}) {
      ${selections.join('\n')}
    }
  `
  const data = await keystoneFetch<Record<string, TopicFromRes[]>>(
    JSON.stringify({ query, variables }),
    false
  )
  throwIfErrors(data.errors)
  return sessions.map((_session, index) => data.data?.[`topics${index}`] || [])
}

/**
 * pick the topics whose speech count grows the most from the previous session
 * to the latest session. A topic without speeches in the previous session
 * counts as 0 there.
 */
const fetchTopIncreasedTopics = async (
  latestSession: SessionFromRes,
  previousSession?: SessionFromRes
): Promise<(TopicFromRes & { increase: number })[]> => {
  const [latestTopics, previousTopics = []] = await fetchTopicsOfSessions(
    previousSession ? [latestSession, previousSession] : [latestSession]
  )
  const previousCounts = new Map(
    previousTopics.map(({ slug, speechCount }) => [slug, speechCount])
  )
  return latestTopics
    .map((topic) => ({
      ...topic,
      increase: topic.speechCount - (previousCounts.get(topic.slug) ?? 0),
    }))
    .sort((a, b) => b.increase - a.increase || b.speechCount - a.speechCount)
    .slice(0, CONGRESS_TOPIC_COUNT)
}

/**
 * fetch speech count of every topic in every given session with one request
 * @returns counts[topicIndex][sessionIndex]
 */
const fetchSpeechCountsBySession = async (
  topics: TopicFromRes[],
  sessions: SessionFromRes[]
): Promise<number[][]> => {
  const declarations: string[] = []
  const selections: string[] = []
  const variables: Record<string, unknown> = {}
  topics.forEach((topic, topicIndex) => {
    sessions.forEach((session, sessionIndex) => {
      const key = `${topicIndex}_${sessionIndex}`
      declarations.push(`$where${key}: SpeechWhereInput!`)
      selections.push(`count${key}: speechesCount(where: $where${key})`)
      variables[`where${key}`] = {
        topics: { some: { slug: { equals: topic.slug } } },
        legislativeMeetingSession: { id: { equals: session.id } },
      }
    })
  })
  if (selections.length === 0) {
    return []
  }
  const query = `
    query HomeSpeechCountsBySession(${declarations.join(', ')}) {
      ${selections.join('\n')}
    }
  `
  const data = await keystoneFetch<Record<string, number>>(
    JSON.stringify({ query, variables }),
    false
  )
  throwIfErrors(data.errors)
  return topics.map((_topic, topicIndex) =>
    sessions.map(
      (_session, sessionIndex) =>
        data.data?.[`count${topicIndex}_${sessionIndex}`] ?? 0
    )
  )
}

export const fetchCongressRecentFocus = async (): Promise<
  HomeCongressTopic[]
> => {
  const sessions = await fetchRecentSessions()
  const latestSession = sessions[sessions.length - 1]
  if (!latestSession) {
    return []
  }
  const topics = await fetchTopIncreasedTopics(
    latestSession,
    sessions[sessions.length - 2]
  )
  const counts = await fetchSpeechCountsBySession(topics, sessions)
  // the chart always has CHART_SESSION_COUNT points, sessions which do not
  // exist yet are filled with 0 in front of the oldest one
  const paddingPoints: HomeChartDataPoint[] = Array.from(
    { length: Math.max(CHART_SESSION_COUNT - sessions.length, 0) },
    () => ({ term: '', count: 0 })
  )
  return topics.map((topic, topicIndex) => {
    const chartData: HomeChartDataPoint[] = [
      ...paddingPoints,
      ...sessions.map((session, sessionIndex) => ({
        term: `${session.legislativeMeeting.term}屆${session.term}會期`,
        count: counts[topicIndex]?.[sessionIndex] ?? 0,
      })),
    ]
    return {
      slug: topic.slug,
      title: topic.title,
      speechCount: topic.speechCount,
      legislatorCount: topic.legislatorCount,
      increase: topic.increase,
      chartData,
    }
  })
}

type FeaturedCouncilTopicFromRes = {
  slug: string
  title: string
  speechCount: number
  billCount: number
  councilorCount: number
}

/**
 * fetch the most discussed featured topic of every council in its latest term
 */
export const fetchCouncilRecentFocus = async (): Promise<
  HomeCouncilTopic[]
> => {
  const declarations = VALID_COUNCILS.map(
    (_, index) => `$city${index}: String!`
  )
  const selections = VALID_COUNCILS.map(
    (_, index) => `
      topic${index}: featuredCouncilTopics(city: $city${index}) {
        slug
        title
        speechCount
        billCount
        councilorCount
      }`
  )
  const variables = Object.fromEntries(
    VALID_COUNCILS.map((city, index) => [`city${index}`, city])
  )
  const query = `
    query HomeFeaturedCouncilTopics(${declarations.join(', ')}) {
      ${selections.join('\n')}
    }
  `
  const data = await keystoneFetch<
    Record<string, FeaturedCouncilTopicFromRes[]>
  >(JSON.stringify({ query, variables }), false)
  throwIfErrors(data.errors)
  return VALID_COUNCILS.flatMap((city, index) => {
    // topics are ordered by speech count, bill count & councilor count
    const topic = data.data?.[`topic${index}`]?.[0]
    return topic ? [{ ...topic, city }] : []
  })
}

// one section failing should not hide the other one
const settle = <T>(result: PromiseSettledResult<T[]>, name: string): T[] => {
  if (result.status === 'fulfilled') {
    return result.value
  }
  logger.error(
    { errMsg: result.reason },
    `failed to fetch ${name} recent focus`
  )
  return []
}

const fetchRecentFocus = async (): Promise<HomeRecentFocus> => {
  const [congress, council] = await Promise.allSettled([
    fetchCongressRecentFocus(),
    fetchCouncilRecentFocus(),
  ])
  return {
    congress: settle(congress, 'congress'),
    council: settle(council, 'council'),
  }
}

export default fetchRecentFocus
