'use client'
import React, { type FC } from 'react'
import styled from 'styled-components'
// @twreporter
import { colorGrayscale } from '@twreporter/core/lib/constants/color'
import { H4 } from '@twreporter/react-components/lib/text/headline'
import { P1 } from '@twreporter/react-components/lib/text/paragraph'
import mq from '@twreporter/core/lib/utils/media-query'
import { CITY_LABEL } from '@twreporter/congress-dashboard-shared/lib/constants/city'
// components
import CongressSection from '@/components/home/components/recent-focus/congress-section'
import CouncilSection from '@/components/home/components/recent-focus/council-section'
// constants
import { InternalRoutes } from '@/constants/routes'
// types
import type { HomeCongressTopic, HomeCouncilTopic } from '@/types/home'

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`

const TitleAndDescription = styled.div`
  display: flex;
  flex-direction: column;
`

const Title = styled(H4)`
  color: ${colorGrayscale.gray800};
`

const Description = styled(P1)`
  color: ${colorGrayscale.gray700};
`

const ListContainer = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: 24px;
  ${mq.tabletAndAbove`
    grid-template-columns: repeat(2, 1fr);
  `}
`

const getCongressDescription = (
  increase: number,
  speechCount: number,
  legislatorCount: number
) => {
  if (increase > 0) {
    return `發言數增加 ${increase} 筆（${legislatorCount}人）`
  }
  if (increase < 0) {
    return `發言數減少 ${-increase} 筆（${legislatorCount}人）`
  }
  return `發言數持平，共 ${speechCount} 筆（${legislatorCount}人）`
}

type RecentFocusProps = {
  congressTopics: HomeCongressTopic[]
  councilTopics: HomeCouncilTopic[]
}

const RecentFocus: FC<RecentFocusProps> = ({
  congressTopics,
  councilTopics,
}) => {
  if (!congressTopics.length && !councilTopics.length) {
    return null
  }

  const topicData = congressTopics.map((topic) => ({
    title: topic.title,
    description: getCongressDescription(
      topic.increase,
      topic.speechCount,
      topic.legislatorCount
    ),
    chartData: topic.chartData,
    href: `${InternalRoutes.Topic}/${encodeURIComponent(topic.slug)}`,
  }))
  const councilData = councilTopics.map((topic) => ({
    title: `${CITY_LABEL[topic.city]} ✕ ${topic.title}`,
    description: `共 ${topic.speechCount} 筆發言、${topic.billCount} 筆議案（${topic.councilorCount}人）`,
    href: `${InternalRoutes.CouncilTopic(
      encodeURIComponent(topic.city)
    )}/${encodeURIComponent(topic.slug)}`,
  }))
  return (
    <Container>
      <TitleAndDescription>
        <Title text="近期熱門議題" />
        <Description text="查看近期立法院和六都議會中，哪些議題討論正在升溫" />
      </TitleAndDescription>
      <ListContainer>
        <CongressSection topicData={topicData} />
        <CouncilSection councilList={councilData} />
      </ListContainer>
    </Container>
  )
}

export default RecentFocus
