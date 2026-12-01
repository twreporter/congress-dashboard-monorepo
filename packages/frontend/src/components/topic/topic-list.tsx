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
  SummaryCount,
  SummaryHeader,
  EmptyState,
  EmptyStateText,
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
  type SummaryCardProps,
  type CardsOfTheYearProps,
} from '@/components/sidebar/card'
import { Issue, type IssueProps } from '@/components/sidebar/follow-more'
import { Loader } from '@/components/loader'
import FilterModal from '@/components/sidebar/filter-modal'
import { FollowMoreErrorState } from '@/components/sidebar/error-state'
import FollowPillButton from '@/components/general-article/follow-pill-button'
// types
import type { TabProps } from '@/components/sidebar/type'
import type { SpeechDataForTopic } from '@/types/speech'
// constants
import { InternalRoutes } from '@/constants/routes'
// fetcher
import { fetchTopTopicsForLegislator } from '@/fetchers/topic'
// z-index
import { ZIndex } from '@/styles/z-index'

const maxTabs = 5
const mapToTabItems = (items: LegislatorData[]): TabProps[] =>
  items.map((legislator) => ({ ...legislator, showAvatar: true }))

export const TopicContainer = styled.div`
  gap: 12px;
  display: flex;
  flex-wrap: wrap;
  a {
    text-decoration: none;
  }
`

const FilterMask = styled.div<{ $show: boolean }>`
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

const FilterBox = styled.div<{ $show: boolean }>`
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

type LegislatorData = {
  name: string
  slug: string
  avatar?: string
  count: number
}

type TopicListProps = {
  isLoading?: boolean
  topicTitle: string
  topicSlug: string
  legislatorsData: LegislatorData[]
  speechesByLegislator: Record<string, SpeechDataForTopic[]>
  currentMeetingTerm: number
  currentMeetingSession: number[]
  // Legislator to open on, e.g. from a saved legislator x topic follow.
  initialLegislatorSlug?: string | null
  // Sessions to save a follow with; undefined for all sessions.
  followSessionTerms?: number[]
}

const TopicList: React.FC<TopicListProps> = ({
  isLoading = true,
  topicTitle,
  topicSlug,
  legislatorsData,
  speechesByLegislator,
  currentMeetingTerm,
  currentMeetingSession,
  initialLegislatorSlug,
  followSessionTerms,
}) => {
  const [showFilter, setShowFilter] = useState(false)
  const [tabList, setTabList] = useState(() =>
    pickInitialTabs(
      mapToTabItems(legislatorsData),
      maxTabs,
      initialLegislatorSlug
    )
  )
  const [selectedTab, setSelectedTab] = useState(() =>
    indexOfSlug(tabList, initialLegislatorSlug)
  )

  useEffect(() => {
    const tabs = pickInitialTabs(
      mapToTabItems(legislatorsData),
      maxTabs,
      initialLegislatorSlug
    )
    setTabList(tabs)
    setSelectedTab(indexOfSlug(tabs, initialLegislatorSlug))
  }, [legislatorsData, initialLegislatorSlug])

  const selectedLegislator = useMemo(() => {
    if (legislatorsData.length === 0 || !tabList[selectedTab]) return null

    const currentSlug = tabList[selectedTab].slug
    return (
      legislatorsData.find((legislator) => legislator.slug === currentSlug) ||
      null
    )
  }, [legislatorsData, selectedTab, tabList])

  const summaryList = useMemo<SummaryCardProps[]>(() => {
    if (!selectedLegislator || !speechesByLegislator[selectedLegislator.slug])
      return []

    return speechesByLegislator[selectedLegislator.slug].map(
      ({ title, date, summaryFallback, slug }) => ({
        title,
        date: new Date(date),
        summary: summaryFallback || '',
        slug,
      })
    )
  }, [selectedLegislator, speechesByLegislator])

  const {
    data: topTopics,
    error: topTopicsError,
    isLoading: isLoadingTopTopics,
  } = useSWR(
    selectedLegislator?.slug
      ? [
          'fetchTopTopicsForLegislator',
          selectedLegislator.slug,
          currentMeetingTerm,
          currentMeetingSession,
        ]
      : null,
    ([, slug, term, sessions]) =>
      fetchTopTopicsForLegislator({
        legislatorSlug: slug,
        legislativeMeeting: term,
        legislativeMeetingSession: sessions,
      })
  )

  const issueList = useMemo<(IssueProps & { slug: string })[]>(() => {
    if (!selectedLegislator || topTopicsError || !topTopics) return []
    return topTopics
  }, [selectedLegislator, topTopics, topTopicsError])

  const followMoreTitle = useMemo(
    () =>
      selectedLegislator ? `${selectedLegislator.name} 最關注的五大議題：` : '',
    [selectedLegislator]
  )

  const summaryGroupByYear = useMemo(
    () => groupSummary(summaryList),
    [summaryList]
  )

  const openFilter = useCallback((e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setShowFilter(true)
  }, [])

  const handleTabChange = useCallback((index: number) => {
    setSelectedTab(index)
  }, [])

  const handleFilterConfirm = useCallback((filterList: TabProps[]) => {
    setTabList(
      filterList.map((legislator) => ({ ...legislator, showAvatar: true }))
    )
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

  if (legislatorsData.length === 0) {
    return (
      <Container>
        <Title $isEmpty={true} text="發言摘要" />
        <Body>
          <EmptyState>
            <EmptyStateText text="所選會期無發言資訊" />
          </EmptyState>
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
              text={`共 ${summaryList.length} 筆發言`}
            />
            {selectedLegislator ? (
              <FollowPillButton
                text="追蹤此組合"
                followingText="已追蹤組合"
                target={{
                  kind: 'combo',
                  title: `${selectedLegislator.name} x ${topicTitle}`,
                  combo: 'topicLegislator',
                  source: 'topic',
                  sessionTerms: followSessionTerms,
                  params: {
                    topicSlug,
                    legislatorSlug: selectedLegislator.slug,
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
          {isLoadingTopTopics && <Loader useAbsolute={false} />}
          {!isLoadingTopTopics && topTopicsError && <FollowMoreErrorState />}
          {issueList.length > 0 && (
            <TopicContainer>
              {issueList.map((props, index) => (
                <Link
                  href={`${InternalRoutes.Topic}/${
                    props.slug
                  }?meetingTerm=${currentMeetingTerm}&sessionTerm=${JSON.stringify(
                    currentMeetingSession
                  )}`}
                  key={`follow-more-issue-${index}`}
                >
                  <Issue {...props} />
                </Link>
              ))}
            </TopicContainer>
          )}
        </FollowMoreItems>
      </Body>
      <FilterMask $show={showFilter}>
        <FilterBox $show={showFilter}>
          <FilterModal
            title={`${topicTitle} 的相關發言篩選`}
            slug={topicSlug}
            initialOption={legislatorsData}
            placeholder={'篩選立委'}
            initialSelectedOption={tabList}
            onClose={closeFilter}
            onConfirmSelection={handleFilterConfirm}
          />
        </FilterBox>
      </FilterMask>
    </Container>
  )
}

export default React.memo(TopicList)
