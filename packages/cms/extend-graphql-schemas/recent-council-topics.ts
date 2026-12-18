import type { KeystoneContext } from '@keystone-6/core/types'
import { gql } from 'graphql-tag'
import { getRecentCouncilTopicsSql } from '../custom-sql/recentCouncilTopics'
import { allowAllRoles } from '../lists/utils/access-control-list'

export const recentCouncilTopicsTypeDefs = gql`
  type RecentCouncilTopic {
    city: String!
    slug: String!
    title: String!
    speechCount: Int!
    billCount: Int!
    councilorCount: Int!
  }
  extend type Query {
    recentCouncilTopics(cities: [String!]!): [RecentCouncilTopic!]!
  }
`

type Row = {
  city: string
  slug: string
  title: string
  speechCount: bigint
  billCount: bigint
  councilorCount: bigint
}

export const recentCouncilTopicsResolver = {
  Query: {
    recentCouncilTopics: async (
      _root: unknown,
      { cities }: { cities: string[] },
      context: KeystoneContext
    ) => {
      const allowed = await allowAllRoles()({
        context,
        session: context.session,
        listKey: 'CouncilTopic',
        operation: 'query',
      })
      if (!allowed) throw new Error('Access denied')
      if (!cities.length) return []

      const rows: Row[] = await context.prisma.$queryRaw(
        getRecentCouncilTopicsSql(cities)
      )
      return rows.map(
        ({ speechCount, billCount, councilorCount, ...topic }) => ({
          ...topic,
          speechCount: Number(speechCount),
          billCount: Number(billCount),
          councilorCount: Number(councilorCount),
        })
      )
    },
  },
}
