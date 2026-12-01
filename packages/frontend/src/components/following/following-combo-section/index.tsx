'use client'
import React, { type FC } from 'react'
import styled from 'styled-components'
// @twreporter
import mq from '@twreporter/core/lib/utils/media-query'
// components
import { FollowingTopicCard } from '@/components/following/following-topic-card'
import { SectionFilter } from '@/components/following/section-filter'
import { SectionPagination } from '@/components/following/section-pagination'
import { EmptyState } from '@/components/following/empty-state'
import { SectionLoading } from '@/components/following/section/loading'
// constants
import { FOLLOWING_SCOPE } from '@/components/following/constants'
// hooks
import { useFollowingPage } from '@/components/following/hook/use-following'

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
  const {
    items: comboList,
    isLoading,
    scope,
    onScopeChange,
    currentPage,
    totalPages,
    handleClickPrev,
    handleClickNext,
  } = useFollowingPage('combo')
  if (isLoading) return <SectionLoading />
  return (
    <Container>
      <CardSection>
        {comboList.length === 0 ? (
          <>
            {scope !== FOLLOWING_SCOPE.ALL ? (
              <SectionFilter activeKey={scope} onChange={onScopeChange} />
            ) : null}
            <EmptyState emptyType="「人物 ✕ 議題」" />
          </>
        ) : (
          <>
            <CardWrapper>
              {comboList.map((combo) => (
                <FollowingTopicCard
                  key={combo.id}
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
            <SectionFilter activeKey={scope} onChange={onScopeChange} />
            <SectionPagination
              currentPage={currentPage}
              totalPages={totalPages}
              handleClickPrev={handleClickPrev}
              handleClickNext={handleClickNext}
            />
          </>
        )}
      </CardSection>
    </Container>
  )
}
