'use client'
import React, { type FC } from 'react'
import styled from 'styled-components'
// @twreporter
import mq from '@twreporter/core/lib/utils/media-query'
// components
import { FollowingArticleCard } from '@/components/following/following-article-card'
import { SectionPagination } from '@/components/following/section-pagination'
import { EmptyState } from '@/components/following/empty-state'
import { SectionLoading } from '@/components/following/section/loading'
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

export const FollowingBillSection: FC = () => {
  const {
    items: billList,
    isLoading,
    currentPage,
    totalPages,
    handleClickPrev,
    handleClickNext,
  } = useFollowingPage('bill')
  if (isLoading) return <SectionLoading />
  return (
    <Container>
      {billList.length === 0 ? (
        <EmptyState emptyType="議案" />
      ) : (
        <>
          <CardSection>
            <CardWrapper>
              {billList.map((bill) => (
                <FollowingArticleCard key={bill.id} {...bill} />
              ))}
            </CardWrapper>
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
