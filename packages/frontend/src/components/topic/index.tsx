'use client'
import React, { useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
// twreporter
import { TabletAndBelow } from '@twreporter/react-components/lib/rwd'
// components
import TopicList from '@/components/topic/topic-list'
import FilterModal from '@/components/filter-modal'
import TopicStatistics from '@/components/topic/topic-statistics'
import TopicRelatedArticles from '@/components/topic/topic-related-articles'
import TopicOthersWatching from '@/components/topic/topic-others-watching'
import FeedbackBlock from '@/components/layout/feedback-block'
import ContentPageLayout from '@/components/layout/content-page-layout'
import RelatedTopicInElsewhere from '@/components/topic/related-topic-in-elsewhere'
// styles
import {
  Spacing,
  DesktopList,
  DesktopAside,
  TopicListContainer,
} from '@/components/topic/styles'
// constants
import { SelectedQuery } from '@/constants/following'
//  type
import type { TopicData } from '@/types/topic'
// custom hooks
import { useLegislativeMeetingFilters } from '@/hooks/use-filters'
import { useTopicData } from '@/components/topic/hooks/use-topic-data'

type TopicPageProps = {
  topic: TopicData
  currentMeetingTerm: number
  currentMeetingSession: number[]
}

const Topic: React.FC<TopicPageProps> = ({
  topic,
  currentMeetingTerm,
  currentMeetingSession,
}) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [filterCount, setFilterCount] = useState<number>(0)
  const [isLoading, setIsLoading] = useState<boolean>(false)

  // Custom hooks
  const {
    isFilterOpen,
    setIsFilterOpen,
    filterValues,
    handleFilterValueChange,
    legislativeMeetingSessionState,
    filterOptions,
  } = useLegislativeMeetingFilters({
    currentMeetingTerm,
    currentMeetingSession,
  })

  const { legislatorCount, legislatorsData, speechesByLegislator } =
    useTopicData(topic)

  const initialLegislatorSlug = searchParams.get(SelectedQuery.Legislator)
  // A follow of every session carries no session list.
  const followSessionTerms = useMemo(() => {
    const sessions = legislativeMeetingSessionState.legislativeMeetingSessions
    return sessions.length > 0 && currentMeetingSession.length < sessions.length
      ? currentMeetingSession
      : undefined
  }, [
    currentMeetingSession,
    legislativeMeetingSessionState.legislativeMeetingSessions,
  ])

  const openFilter = () => {
    setIsFilterOpen((prev) => !prev)
  }

  const handleSubmit = () => {
    if (!topic || !topic.slug) {
      console.error('Topic data is missing or invalid')
      return
    }

    let sessionTermValue = currentMeetingSession

    try {
      if (filterValues.meetingSession.includes('all')) {
        // Use all available sessions for the selected meeting term
        sessionTermValue =
          legislativeMeetingSessionState.legislativeMeetingSessions.map(
            ({ term }) => term
          )
        setFilterCount(0)
      } else if (filterValues.meetingSession.length > 0) {
        // Use selected sessions
        sessionTermValue = filterValues.meetingSession.map(Number)
        setFilterCount(filterValues.meetingSession.length)
      } else {
        // Fallback to current session if nothing is selected
        console.warn('No meeting sessions selected, using current session')
      }
      const newUrl = `/topics/${topic.slug}?meetingTerm=${
        filterValues.meeting
      }&sessionTerm=${JSON.stringify(sessionTermValue)}`
      setIsLoading(true)
      setIsFilterOpen(false)
      router.push(newUrl)
    } catch (error) {
      console.error('Error processing filter values:', error)
    }
  }

  const pageTitle = `#${topic?.title} 的相關發言摘要`

  useEffect(() => {
    const sessionTermParam = searchParams.get('sessionTerm')
    if (sessionTermParam) {
      try {
        const sessionTermArray = JSON.parse(sessionTermParam)
        if (Array.isArray(sessionTermArray)) {
          if (
            sessionTermArray.length >=
            legislativeMeetingSessionState.legislativeMeetingSessions.length
          ) {
            setFilterCount(0)
          } else {
            setFilterCount(sessionTermArray.length)
          }
        }
      } catch (error) {
        console.error('Error parsing sessionTerm from URL:', error)
        setFilterCount(0)
      }
    } else {
      setFilterCount(0)
    }
  }, [searchParams, legislativeMeetingSessionState])

  useEffect(() => {
    setIsLoading(false)
  }, [legislatorCount, legislatorsData, speechesByLegislator])

  return (
    <>
      <ContentPageLayout
        title={pageTitle}
        currentMeetingTerm={currentMeetingTerm}
        filterCount={filterCount}
        onFilterClick={openFilter}
        followTarget={{
          kind: 'combo',
          title: topic.title,
          combo: 'topic',
          sessionTerms: followSessionTerms,
          params: {
            topicSlug: topic.slug,
            meetingTerm: currentMeetingTerm,
          },
        }}
      >
        <DesktopList>
          <TopicListContainer>
            <TopicList
              isLoading={isLoading}
              topicTitle={topic.title}
              topicSlug={topic.slug}
              legislatorsData={legislatorsData}
              speechesByLegislator={speechesByLegislator}
              currentMeetingTerm={currentMeetingTerm}
              currentMeetingSession={currentMeetingSession}
              initialLegislatorSlug={initialLegislatorSlug}
              followSessionTerms={followSessionTerms}
            />
          </TopicListContainer>
        </DesktopList>
        <DesktopAside>
          <TopicStatistics
            legislatorCount={legislatorCount}
            speechesCount={topic?.speechesCount}
          />
          <TopicRelatedArticles
            relatedArticles={topic?.relatedTwreporterArticles}
          />
          <TopicOthersWatching
            othersWatchingTags={topic?.relatedTopics}
            currentMeetingTerm={currentMeetingTerm}
            currentMeetingSession={currentMeetingSession}
          />
          <RelatedTopicInElsewhere
            relatedCouncilTopic={topic.relatedCouncilTopic}
          />
          <FeedbackBlock eventName="topic" />
        </DesktopAside>
        <TabletAndBelow>
          <TopicStatistics
            legislatorCount={legislatorCount}
            speechesCount={topic?.speechesCount}
          />
          <Spacing $height={32} />
          <TopicListContainer>
            <TopicList
              isLoading={isLoading}
              topicTitle={topic.title}
              topicSlug={topic.slug}
              legislatorsData={legislatorsData}
              speechesByLegislator={speechesByLegislator}
              currentMeetingTerm={currentMeetingTerm}
              currentMeetingSession={currentMeetingSession}
              initialLegislatorSlug={initialLegislatorSlug}
              followSessionTerms={followSessionTerms}
            />
          </TopicListContainer>
          <Spacing $height={8} />
          <TopicRelatedArticles
            relatedArticles={topic?.relatedTwreporterArticles}
          />
          <Spacing $height={8} />
          <TopicOthersWatching
            othersWatchingTags={topic?.relatedTopics}
            currentMeetingTerm={currentMeetingTerm}
            currentMeetingSession={currentMeetingSession}
          />
          <Spacing $height={8} />
          <RelatedTopicInElsewhere
            relatedCouncilTopic={topic.relatedCouncilTopic}
          />
          <Spacing $height={32} />
          <FeedbackBlock eventName="topic" />
        </TabletAndBelow>
      </ContentPageLayout>

      <FilterModal
        isOpen={isFilterOpen}
        setIsOpen={setIsFilterOpen}
        onSubmit={handleSubmit}
        options={filterOptions}
        value={filterValues}
        onChange={handleFilterValueChange}
      />
    </>
  )
}

export default Topic
