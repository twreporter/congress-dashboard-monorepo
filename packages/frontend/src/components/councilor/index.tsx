'use client'
import React from 'react'
import { useSearchParams } from 'next/navigation'
// @twreporter
import { TabletAndBelow } from '@twreporter/react-components/lib/rwd'
import { CITY_LABEL } from '@twreporter/congress-dashboard-shared/lib/constants/city'
// components
import CouncilorInfo from '@/components/councilor/councilor-info'
import CouncilorStatistics from '@/components/councilor/statistic'
import TopicList from '@/components/councilor/topic-list'
import BackToTopButton from '@/components/councilor/back-to-top-button'
import RelatedLinkBlock from '@/components/layout/related-link-block'
import FeedbackBlock from '@/components/layout/feedback-block'
import ContentPageLayout from '@/components/layout/content-page-without-filter-layout'
// styles
import {
  ContentBlock,
  DesktopContainer,
  DesktopAsideLeft,
  DesktopAsideRight,
  ListContainer,
} from '@/components/legislator/styles'
// type
import type { CouncilorMemberData } from '@/types/councilor'
import type { CouncilTopicForFilter } from '@/types/council-topic'
import type { CouncilDistrict } from '@/types/council'
// hooks
import useCouncilorData from '@/components/councilor/hook/use-councilor-data'
// constants
import { SelectedQuery } from '@/constants/following'

type CouncilorProps = {
  slug: string
  districtSlug: CouncilDistrict
  councilorData: CouncilorMemberData
  topicsData: CouncilTopicForFilter[]
}
const Councilor: React.FC<CouncilorProps> = ({
  slug,
  districtSlug,
  councilorData,
  topicsData,
}) => {
  const { councilor, topics } = useCouncilorData(
    slug,
    councilorData,
    topicsData
  )

  const pageTitle = `${councilor.name} 的相關發言與議案`
  const initialTopicSlug = useSearchParams().get(SelectedQuery.Topic)

  return (
    <>
      <ContentPageLayout
        title={pageTitle}
        subtitle={`${CITY_LABEL[councilor.councilMeeting.city]}議會 | 第${
          councilor.councilMeeting.term
        }屆`}
        followTarget={{
          kind: 'member',
          title: councilor.name,
          type: 'councilMember',
          targetId: councilorData.id,
        }}
      >
        <DesktopContainer>
          <DesktopAsideLeft>
            <CouncilorInfo councilor={councilor} />
            <RelatedLinkBlock relatedLink={councilor.relatedLink} />
            <FeedbackBlock eventName="councilor" />
          </DesktopAsideLeft>
          <DesktopAsideRight>
            <CouncilorStatistics
              speechCount={councilor.speechCount}
              proposalSuccessCount={councilor.proposalSuccessCount}
              meetingTermCount={councilor.meetingTermCount}
              meetingTermCountInfo={councilor.meetingTermCountInfo}
            />
            <ListContainer>
              <TopicList
                councilor={councilor}
                topics={topics}
                districtSlug={districtSlug}
                councilMeetingId={councilor.councilMeeting.id}
                councilMeetingTerm={councilor.councilMeeting.term}
                initialTopicSlug={initialTopicSlug}
              />
            </ListContainer>
          </DesktopAsideRight>
        </DesktopContainer>
        <TabletAndBelow>
          <ContentBlock>
            <CouncilorInfo councilor={councilor} />
            <CouncilorStatistics
              speechCount={councilor.speechCount}
              proposalSuccessCount={councilor.proposalSuccessCount}
              meetingTermCount={councilor.meetingTermCount}
              meetingTermCountInfo={councilor.meetingTermCountInfo}
            />
            <RelatedLinkBlock relatedLink={councilor.relatedLink} />
            <ListContainer>
              <TopicList
                councilor={councilor}
                topics={topics}
                districtSlug={districtSlug}
                councilMeetingId={councilor.councilMeeting.id}
                councilMeetingTerm={councilor.councilMeeting.term}
                initialTopicSlug={initialTopicSlug}
              />
            </ListContainer>
            <FeedbackBlock eventName="councilor" />
          </ContentBlock>
        </TabletAndBelow>
      </ContentPageLayout>
      <BackToTopButton />
    </>
  )
}

export default Councilor
