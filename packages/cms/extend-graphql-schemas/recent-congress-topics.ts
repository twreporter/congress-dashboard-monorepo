import { gql } from 'graphql-tag'
import { getRecentCongressTopicsSql } from '../custom-sql/recentCongressTopics'
import { allowAllRoles } from '../lists/utils/access-control-list'
import type { KeystoneContext } from '@keystone-6/core/types'

export const recentCongressTopicsTypeDefs = gql`
  type CongressChartPoint {
    term: String!
    count: Int!
  }
  type RecentCongressTopic {
    slug: String!
    title: String!
    speechCount: Int!
    legislatorCount: Int!
    increase: Int!
    chartData: [CongressChartPoint!]!
  }
  extend type Query {
    recentCongressTopics: [RecentCongressTopic!]!
  }
`

type Topic = {
  slug: string
  title: string
  speechCount: number
  legislatorCount: number
  increase: number
  chartData: { term: string; count: number }[]
}

type Row = {
  slug: string
  title: string
  speechCount: bigint
  legislatorCount: bigint
  increase: bigint
  meetingTerm: number
  sessionTerm: number
  pos: bigint
  sessionCount: bigint
}

export const recentCongressTopicsResolver = {
  Query: {
    recentCongressTopics: async (
      _root: unknown,
      _args: unknown,
      context: KeystoneContext
    ) => {
      const allowed = await allowAllRoles()({
        context,
        session: context.session,
        listKey: 'Speech',
        operation: 'query',
      })
      if (!allowed) throw new Error('Access denied')

      const today = new Date().toLocaleDateString('sv-SE', {
        timeZone: 'Asia/Taipei',
      })
      const rows: Row[] = await context.prisma.$queryRaw(
        getRecentCongressTopicsSql(today)
      )
      const topics = new Map<string, Topic>()
      for (const row of rows) {
        let topic = topics.get(row.slug)
        if (!topic) {
          topic = {
            slug: row.slug,
            title: row.title,
            speechCount: Number(row.speechCount),
            legislatorCount: Number(row.legislatorCount),
            increase: Number(row.increase),
            chartData: Array.from({ length: 5 }, () => ({
              term: '',
              count: 0,
            })),
          }
          topics.set(row.slug, topic)
        }
        // Position 1 is the latest session. Keep missing older points at zero.
        topic.chartData[topic.chartData.length - Number(row.pos)] = {
          term: `${row.meetingTerm}屆${row.sessionTerm}會期`,
          count: Number(row.sessionCount),
        }
      }
      return Array.from(topics.values())
    },
  },
}
