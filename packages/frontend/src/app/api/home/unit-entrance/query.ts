import { fetchLatestMeetings } from '@/app/api/home/latest-meetings'
// constants
import { EXTERNAL_COUNCILS, VALID_COUNCILS } from '@/constants/council'
import { InternalRoutes } from '@/constants/routes'
// type
import type { HomeCouncilEntrance, HomeUnitEntrance } from '@/types/home'

export const externalCouncils: HomeCouncilEntrance[] = EXTERNAL_COUNCILS.map(
  ({ city, term, link }) => ({ city, term, link, isExternal: true })
)

/**
 * fetch the latest term of the legislative yuan and of every opened council
 */
const fetchUnitEntrance = async (): Promise<HomeUnitEntrance> => {
  const { legislative, councils } = await fetchLatestMeetings()
  const internalCouncils: HomeCouncilEntrance[] = VALID_COUNCILS.flatMap(
    (city) => {
      const term = councils.get(city)?.term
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

  return {
    legislativeTerm: legislative?.term,
    councils: [...internalCouncils, ...externalCouncils],
  }
}

export default fetchUnitEntrance
