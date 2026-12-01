'use client'
import React, { type FC } from 'react'
import styled from 'styled-components'
// @twreporter
import mq from '@twreporter/core/lib/utils/media-query'
import {
  TabletAndBelow,
  DesktopAndAbove,
} from '@twreporter/react-components/lib/rwd'
// components
import { FollowingPeopleCard } from '@/components/following/following-people-card'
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

export const FollowingPeopleSection: FC = () => {
  const {
    items: peopleList,
    isLoading,
    scope,
    onScopeChange,
    currentPage,
    totalPages,
    handleClickPrev,
    handleClickNext,
  } = useFollowingPage('people')
  if (isLoading) return <SectionLoading />
  return (
    <Container>
      {peopleList.length === 0 ? (
        <>
          {scope !== FOLLOWING_SCOPE.ALL ? (
            <SectionFilter activeKey={scope} onChange={onScopeChange} />
          ) : null}
          <EmptyState emptyType="立委或議員" />
        </>
      ) : (
        <>
          <CardSection>
            <CardWrapper>
              {peopleList.map((person) => {
                const type =
                  person.type === 'councilor'
                    ? FollowingPeopleCard.Type.COUNCILOR
                    : FollowingPeopleCard.Type.LEGISLATOR
                return (
                  <React.Fragment key={person.id}>
                    <TabletAndBelow>
                      <FollowingPeopleCard
                        {...person}
                        type={type}
                        size={FollowingPeopleCard.Size.S}
                      />
                    </TabletAndBelow>
                    <DesktopAndAbove>
                      <FollowingPeopleCard
                        {...person}
                        type={type}
                        size={FollowingPeopleCard.Size.L}
                      />
                    </DesktopAndAbove>
                  </React.Fragment>
                )
              })}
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
