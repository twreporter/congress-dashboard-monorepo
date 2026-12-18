import { fetchHomeData } from '@/app/api/home/fetch'
import logger from '@/utils/logger'
import { VALID_COUNCILS } from '@/constants/council'
import type {
  HomeCongressTopic,
  HomeCouncilTopic,
  HomeRecentFocus,
} from '@/types/home'

export const fetchCongressRecentFocus = async (): Promise<
  HomeCongressTopic[]
> => {
  const query = `
    query HomeRecentCongressTopics {
      recentCongressTopics {
        slug
        title
        speechCount
        legislatorCount
        increase
        chartData { term count }
      }
    }
  `
  const data = await fetchHomeData<{
    recentCongressTopics: HomeCongressTopic[]
  }>(query)
  return data.recentCongressTopics
}

export const fetchCouncilRecentFocus = async (): Promise<
  HomeCouncilTopic[]
> => {
  const query = `
    query HomeRecentCouncilTopics($cities: [String!]!) {
      recentCouncilTopics(cities: $cities) {
        city
        slug
        title
        speechCount
        billCount
        councilorCount
      }
    }
  `
  const { recentCouncilTopics } = await fetchHomeData<{
    recentCouncilTopics: HomeCouncilTopic[]
  }>(query, { cities: VALID_COUNCILS })
  const byCity = new Map(
    recentCouncilTopics.map((topic) => [topic.city, topic])
  )
  return VALID_COUNCILS.flatMap((city) => byCity.get(city) ?? [])
}

const settle = <T>(result: PromiseSettledResult<T[]>, name: string): T[] => {
  if (result.status === 'fulfilled') return result.value
  logger.error({ errMsg: result.reason }, `failed to fetch ${name} focus`)
  return []
}

const fetchRecentFocus = async (): Promise<{
  data: HomeRecentFocus
  partial: boolean
}> => {
  const [congress, council] = await Promise.allSettled([
    fetchCongressRecentFocus(),
    fetchCouncilRecentFocus(),
  ])
  if (congress.status === 'rejected' && council.status === 'rejected') {
    throw new AggregateError(
      [congress.reason, council.reason],
      'Failed to fetch both recent focus sections'
    )
  }
  return {
    partial: congress.status === 'rejected' || council.status === 'rejected',
    data: {
      congress: settle(congress, 'congress'),
      council: settle(council, 'council'),
    },
  }
}

export default fetchRecentFocus
