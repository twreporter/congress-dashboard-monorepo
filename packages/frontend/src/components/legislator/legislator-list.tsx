'use client'
import React, { useMemo, useState, useCallback, useEffect } from 'react'
import styled from 'styled-components'
import useSWR from 'swr'
import Link from 'next/link'
// @twreporter
import {
  colorGrayscale,
  colorOpacity,
} from '@twreporter/core/lib/constants/color'
import mq from '@twreporter/core/lib/utils/media-query'
import { P1 } from '@twreporter/react-components/lib/text/paragraph'
// Common components
import {
  Container,
  Title,
  Body,
  SummarySection,
  EmptyState,
  EmptyStateColumn,
  EmptyStateTitle,
  EmptyStateText,
  SummaryCount,
  SummaryHeader,
} from '@/components/layout/speech-summary-list/layout'
import TabNavigation from '@/components/layout/speech-summary-list/tab-navigation'
import {
  indexOfSlug,
  pickInitialTabs,
} from '@/components/layout/speech-summary-list/initial-tabs'
import FollowMoreItems from '@/components/layout/speech-summary-list/follow-more-items'
//  components
import { groupSummary } from '@/components/sidebar'
import CardsOfTheYear, {
  type CardsOfTheYearProps,
} from '@/components/sidebar/card'
import { Legislator } from '@/components/sidebar/follow-more'
import { Loader } from '@/components/loader'
import FilterModal from '@/components/sidebar/filter-modal'
import { FollowMoreErrorState } from '@/components/sidebar/error-state'
import FollowPillButton from '@/components/general-article/follow-pill-button'
// type
import type { TabProps } from '@/components/sidebar/type'
import type { SpeechDataForSidebar } from '@/types/speech'
// utils
import { fetchTopLegislatorsBySpeechCount } from '@/fetchers/legislator'
// constants
import { InternalRoutes } from '@/constants/routes'
// z-index
import { ZIndex } from '@/styles/z-index'

const maxTabs = 5
const mapToTabItems = (items: TabProps[]): TabProps[] =>
  items.map((item) => ({ ...item, showAvatar: false }))

export const LegislatorContainer = styled.div`
  gap: 24px;
  display: flex;
  overflow-x: scroll;
  scrollbar-width: none;
  margin-left: -24px;
  margin-right: -24px;
  padding-left: 24px;
  padding-right: 24px;
  a {
    text-decoration: none;
  }
`

export const FilterMask = styled.div<{ $show: boolean }>`
  visibility: ${(props) => (props.$show ? 'visible' : 'hidden')};
  transition: visibility 0.3s ease-in-out;
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background-color: ${colorOpacity['black_0.2']};
  z-index: ${ZIndex.SideBar};
`

export const FilterBox = styled.div<{ $show: boolean }>`
  transform: translateX(${(props) => (props.$show ? 0 : '100%')});
  transition: transform 0.3s ease-in-out;
  position: fixed;
  top: 0;
  right: 0;
  width: 520px;
  height: 100vh;
  background-color: ${colorGrayscale.white};
  overflow-x: hidden;
  overflow-y: hidden;
  box-shadow: 0px 0px 24px 0px ${colorOpacity['black_0.1']};
  z-index: ${ZIndex.SideBar};
  ${mq.mobileOnly`
    width: 100vw;
  `}
`

type LegislatorListProps = {
  isLoading?: boolean
  legislatorSlug: string
  legislatorName: string
  legislatorNote?: string
  topics: { name: string; slug: string; count: number }[]
  speechesByTopic: Record<string, SpeechDataForSidebar[]>
  currentMeetingTerm: number
  currentMeetingSession: number[]
  // Topic to open on, e.g. from a saved legislator x topic follow.
  initialTopicSlug?: string | null
  // Sessions to save a follow with; undefined for all sessions.
  followSessionTerms?: number[]
}

const LegislatorList: React.FC<LegislatorListProps> = ({
  isLoading = true,
  legislatorSlug,
  legislatorName,
  legislatorNote,
  topics,
  speechesByTopic,
  currentMeetingTerm,
  currentMeetingSession,
  initialTopicSlug,
  followSessionTerms,
}) => {
  const [showFilter, setShowFilter] = useState(false)

  const [tabList, setTabList] = useState(() =>
    pickInitialTabs(mapToTabItems(topics), maxTabs, initialTopicSlug)
  )
  const [selectedTab, setSelectedTab] = useState(() =>
    indexOfSlug(tabList, initialTopicSlug)
  )
  useEffect(() => {
    const tabs = pickInitialTabs(
      mapToTabItems(topics),
      maxTabs,
      initialTopicSlug
    )
    setTabList(tabs)
    setSelectedTab(indexOfSlug(tabs, initialTopicSlug))
  }, [topics, initialTopicSlug])

  const selectedTopic = useMemo(() => {
    if (topics.length === 0 || !tabList[selectedTab]) return null
    const currentSlug = tabList[selectedTab].slug
    return topics.find((topic) => topic.slug === currentSlug) || null
  }, [topics, selectedTab, tabList])

  const followMoreTitle = useMemo(
    () => (selectedTopic ? `${selectedTopic.name} 主題的其他人：` : ''),
    [selectedTopic]
  )

  const speechCount = selectedTopic
    ? speechesByTopic[selectedTopic.slug]?.length ?? 0
    : 0

  const summaryGroupByYear = useMemo(() => {
    if (!selectedTopic) return []
    return groupSummary(
      speechesByTopic[selectedTopic.slug].map(
        ({ title, date, summaryFallback, slug }) => ({
          title,
          date: new Date(date),
          summary: summaryFallback || '',
          slug,
        })
      )
    )
  }, [selectedTopic, speechesByTopic])

  const {
    data: topLegislators = [],
    error: swrError,
    isLoading: isLoadingTopLegislators,
  } = useSWR(
    selectedTopic
      ? [
          'fetchTopLegislators',
          selectedTopic.slug,
          currentMeetingTerm,
          currentMeetingSession,
          legislatorSlug,
        ]
      : null,
    ([, topicSlug, term, sessions, slug]) =>
      fetchTopLegislatorsBySpeechCount({
        topicSlug,
        legislativeMeetingTerm: term,
        legislativeMeetingSessionTerms: sessions,
        legislatorSlug: slug,
      })
  )
  const legislatorList =
    !swrError && selectedTopic
      ? topLegislators.filter(({ count }) => count > 0)
      : []

  const openFilter = useCallback((e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setShowFilter(true)
  }, [])

  const handleTabChange = useCallback((index: number) => {
    setSelectedTab(index)
  }, [])

  const handleFilterConfirm = useCallback((filterList: TabProps[]) => {
    setTabList(filterList.map((topic) => ({ ...topic, showAvatar: false })))
    setSelectedTab(0)
  }, [])

  const closeFilter = useCallback(() => {
    setShowFilter(false)
  }, [])

  if (isLoading) {
    return (
      <Container>
        <Title $isEmpty={true} text="發言摘要" />
        <Body>
          <EmptyState>
            <Loader useAbsolute={false} />
          </EmptyState>
        </Body>
      </Container>
    )
  }

  if (topics.length === 0) {
    return (
      <Container>
        <Title $isEmpty={true} text="發言摘要" />
        <Body>
          <EmptyStateColumn>
            <EmptyStateTitle text="所選會期無發言資訊" />
            {legislatorNote ? <EmptyStateText text={legislatorNote} /> : null}
          </EmptyStateColumn>
        </Body>
      </Container>
    )
  }

  return (
    <Container>
      <Title text="發言摘要" />
      <TabNavigation
        tabs={tabList}
        selectedTab={selectedTab}
        setSelectedTab={handleTabChange}
        onFilterClick={openFilter}
      />
      <Body>
        <SummarySection>
          <SummaryHeader>
            <SummaryCount
              weight={P1.Weight.BOLD}
              text={`共 ${speechCount} 筆發言`}
            />
            {selectedTopic ? (
              <FollowPillButton
                text="追蹤此組合"
                followingText="已追蹤組合"
                target={{
                  kind: 'combo',
                  title: `${legislatorName} x ${selectedTopic.name}`,
                  combo: 'topicLegislator',
                  source: 'legislator',
                  sessionTerms: followSessionTerms,
                  params: {
                    topicSlug: selectedTopic.slug,
                    legislatorSlug,
                    meetingTerm: currentMeetingTerm,
                  },
                }}
              />
            ) : null}
          </SummaryHeader>
          {summaryGroupByYear.map(
            (props: CardsOfTheYearProps, index: number) => (
              <CardsOfTheYear {...props} key={`summary-of-the-year-${index}`} />
            )
          )}
        </SummarySection>
        <FollowMoreItems title={followMoreTitle}>
          {isLoadingTopLegislators && <Loader useAbsolute={false} />}
          {!isLoadingTopLegislators && swrError && <FollowMoreErrorState />}
          {legislatorList.length > 0 ? (
            <LegislatorContainer>
              {legislatorList.map((props, index: number) => (
                <Link
                  href={`${InternalRoutes.Legislator}/${
                    props.slug
                  }?meetingTerm=${currentMeetingTerm}&sessionTerm=${JSON.stringify(
                    currentMeetingSession
                  )}`}
                  key={`follow-more-legislator-${index}`}
                >
                  <Legislator {...props} />
                </Link>
              ))}
            </LegislatorContainer>
          ) : null}
        </FollowMoreItems>
      </Body>
      <FilterMask $show={showFilter}>
        <FilterBox $show={showFilter}>
          <FilterModal
            title={`${legislatorName} 的相關發言篩選`}
            slug={legislatorSlug}
            initialOption={topics}
            placeholder={'篩選議題'}
            initialSelectedOption={tabList}
            onClose={closeFilter}
            onConfirmSelection={handleFilterConfirm}
          />
        </FilterBox>
      </FilterMask>
    </Container>
  )
}

export default React.memo(LegislatorList)
