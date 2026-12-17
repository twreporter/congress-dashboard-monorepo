import keystoneFetch from '@/app/api/_graphql/keystone'
// constants
import { EXTERNAL_COUNCILS, VALID_COUNCILS } from '@/constants/council'
import { InternalRoutes } from '@/constants/routes'
// type
import type { HomeCouncilEntrance, HomeUnitEntrance } from '@/types/home'

/**
 * fetch the latest term of the legislative yuan and of every opened council
 */
const fetchUnitEntrance = async (): Promise<HomeUnitEntrance> => {
  const query = `
    query HomeUnitEntrance($where: CouncilMeetingWhereInput!) {
      legislativeMeetings(orderBy: [{ term: desc }], take: 1) {
        term
      }
      councilMeetings(where: $where) {
        city
        term
      }
    }
  `
  const variables = { where: { city: { in: [...VALID_COUNCILS] } } }
  const data = await keystoneFetch<{
    legislativeMeetings: { term: number }[]
    councilMeetings: { city: string; term: number }[]
  }>(JSON.stringify({ query, variables }), false)
  if (data.errors?.length) {
    throw new Error(data.errors.map(({ message }) => message).join('; '))
  }

  const latestTerms = new Map<string, number>()
  for (const { city, term } of data.data?.councilMeetings || []) {
    latestTerms.set(city, Math.max(term, latestTerms.get(city) ?? 0))
  }
  const internalCouncils: HomeCouncilEntrance[] = VALID_COUNCILS.flatMap(
    (city) => {
      const term = latestTerms.get(city)
      return term
        ? [
            {
              city,
              term,
              link: `${InternalRoutes.Council}/${city}`,
              isExternal: false,
            },
          ]
        : []
    }
  )
  const externalCouncils: HomeCouncilEntrance[] = EXTERNAL_COUNCILS.map(
    ({ city, term, link }) => ({ city, term, link, isExternal: true })
  )

  return {
    legislativeTerm: data.data?.legislativeMeetings?.[0]?.term,
    councils: [...internalCouncils, ...externalCouncils],
  }
}

export default fetchUnitEntrance
