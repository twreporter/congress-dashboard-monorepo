'use client'
import React, { type FC } from 'react'
import styled from 'styled-components'
// @twreporter
import mq from '@twreporter/core/lib/utils/media-query'
// components
import { FollowingArticleCard } from '@/components/following/following-article-card'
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

export const FollowingSpeechSection: FC = () => {
  const {
    items: speechList,
    isLoading,
    scope,
    onScopeChange,
    currentPage,
    totalPages,
    handleClickPrev,
    handleClickNext,
  } = useFollowingPage('speech')
  if (isLoading) return <SectionLoading />
  return (
    <Container>
      {speechList.length === 0 ? (
        <>
          {scope !== FOLLOWING_SCOPE.ALL ? (
            <SectionFilter activeKey={scope} onChange={onScopeChange} />
          ) : null}
          <EmptyState emptyType="發言全文" />
        </>
      ) : (
        <>
          <CardSection>
            <CardWrapper>
              {speechList.map((speech) => (
                <FollowingArticleCard key={speech.id} {...speech} />
              ))}
            </CardWrapper>
            <SectionFilter activeKey={scope} onChange={onScopeChange} />
          </CardSection>
          <SectionPagination
            currentPage={currentPage}
            totalPages={totalPages}
            handleClickPrev={handleClickPrev}
            handleClickNext={handleClickNext}
          />
        </>
      )}
    </Container>
  )
}
