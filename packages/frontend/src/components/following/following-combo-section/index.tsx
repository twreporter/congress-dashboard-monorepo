'use client'
import React, { type FC, useState } from 'react'
import styled from 'styled-components'
// @twreporter
import mq from '@twreporter/core/lib/utils/media-query'
// components
import { FollowingTopicCard } from '@/components/following/following-topic-card'
import { SectionFilter } from '@/components/following/section-filter'
import { SectionPagination } from '@/components/following/section-pagination'
import { EmptyState } from '@/components/following/empty-state'
// constants
import {
  DEFAULT_FOLLOWING_SCOPE,
  matchesScope,
  type FollowingScope,
} from '@/components/following/constants'
// mock data
import { MOCK_COMBO_LIST } from '@/components/following/mock-data'

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 48px;
  padding-top: 32px;
  ${mq.desktopAndAbove`
    gap: 64px;
    padding-top: 40px;
  `}
`

const CardSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 32px;
  width: 100%;
`

const CardWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  ${mq.tabletAndAbove`
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 24px;
  `}
`

export const FollowingComboSection: FC = () => {
  const [scope, setScope] = useState<FollowingScope>(DEFAULT_FOLLOWING_SCOPE)
  const comboList = MOCK_COMBO_LIST.filter((combo) =>
    matchesScope(scope, combo.scope)
  ).slice(0, 10)
  return (
    <Container>
      <CardSection>
        {comboList.length === 0 ? (
          <EmptyState emptyType="「人物 ✕ 議題」" />
        ) : (
          <>
            <CardWrapper>
              {comboList.map((combo, index) => (
                <FollowingTopicCard
                  key={index}
                  {...combo}
                  topicType={FollowingTopicCard.TopicType.COMBO}
                  type={
                    combo.scope === 'local'
                      ? FollowingTopicCard.Type.LOCAL
                      : FollowingTopicCard.Type.LEGISLATIVE
                  }
                />
              ))}
            </CardWrapper>
            <SectionFilter activeKey={scope} onChange={setScope} />
            <SectionPagination
              currentPage={1}
              totalPages={10}
              handleClickPrev={() => {}}
              handleClickNext={() => {}}
            />
          </>
        )}
      </CardSection>
    </Container>
  )
}
