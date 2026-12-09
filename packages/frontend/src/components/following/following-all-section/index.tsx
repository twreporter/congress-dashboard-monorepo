'use client'
import React, { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import styled from 'styled-components'
import Link from 'next/link'
// @twreporter
import mq from '@twreporter/core/lib/utils/media-query'
import { colorGrayscale } from '@twreporter/core/lib/constants/color'
import {
  TabletAndBelow,
  DesktopAndAbove,
} from '@twreporter/react-components/lib/rwd'
import { PillButton } from '@twreporter/react-components/lib/button'
import { P1 } from '@twreporter/react-components/lib/text/paragraph'
// components
import { FollowingComboCard } from '@/components/following/following-combo-card'
import { FollowingArticleCard } from '@/components/following/following-article-card'
import { FollowingPeopleCard } from '@/components/following/following-people-card'
// constants
import {
  FOLLOWING_TAB,
  getFollowingTabPath,
} from '@/components/following/constants'
import { SectionLoading } from '@/components/following/section/loading'
import { useFollowingSection } from '@/components/following/hook/use-following'
// styles
import {
  SectionWrapper,
  SectionTitle,
  SectionDescription,
} from '@/components/following/section/styles'

const TopicsSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  ${mq.desktopAndAbove`
    gap: 24px;
  `}
`

const TopicCardContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  ${mq.tabletAndAbove`
    flex-direction: row;
    gap: 24px;
  `}
`

const PeopleSection = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`

const FollowingPeopleCardWrapper = styled.div<{ $isEmpty?: boolean }>`
  display: flex;
  flex-direction: column;
  padding-top: 20px;
  padding-bottom: 24px;
  gap: 20px;
  ${mq.tabletAndAbove`
    display: ${({ $isEmpty }: { $isEmpty?: boolean }) =>
      $isEmpty ? 'flex' : 'grid'};
    grid-template-columns: repeat(2, 1fr);
    gap: 24px;
  `}
  ${mq.desktopAndAbove`
    padding-top: 24px;
    padding-bottom: 32px;
  `}
`

const SpeechSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  ${mq.desktopAndAbove`
    gap: 24px;
  `}
`

const FollowingArticleSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  ${mq.desktopAndAbove`
    gap: 32px;
  `}
`

const FollowingArticleCardWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  ${mq.tabletAndAbove`
    display: grid;
    gap: 24px;
  `}
  ${mq.tabletOnly`
    grid-template-columns: repeat(2, 1fr);
  `}
  ${mq.desktopAndAbove`
    grid-template-columns: repeat(3, 1fr);
  `}
`

const MoreButtonContainer = styled.div`
  display: flex;
  flex-direction: row;
  justify-content: center;
  width: 100%;
  gap: 16px;
`

const MoreButton = styled(PillButton)`
  width: 100% !important;
  justify-content: center;
  border-color: ${colorGrayscale.gray600} !important;
  color: ${colorGrayscale.gray600} !important;
  &:hover {
    border-color: ${colorGrayscale.gray800} !important;
    color: ${colorGrayscale.gray800} !important;
  }
  ${mq.tabletAndAbove`
    width: fit-content !important;
  `}
`

const EmptyState = styled.div`
  margin-top: 160px;
  margin-bottom: 160px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
`

const EmptyStateText = styled(P1)`
  color: ${colorGrayscale.gray700};
`

const EmptyStateLinkContainer = styled.div`
  display: flex;
  flex-direction: row;
`

const EmptyStateLink = styled(Link)`
  color: ${colorGrayscale.gray700};
  text-decoration: underline;
`

const PEOPLE_PREVIEW_SIZE = 4
const ARTICLE_PREVIEW_SIZE = 3

export const FollowingAllSection = () => {
  const router = useRouter()
  const combo = useFollowingSection('combo', { pageSize: 2 })
  const topic = useFollowingSection('topic', { pageSize: 2 })
  const people = useFollowingSection('people', {
    pageSize: PEOPLE_PREVIEW_SIZE,
  })
  const article = useFollowingSection('article', {
    pageSize: ARTICLE_PREVIEW_SIZE,
  })

  const goToTab = useCallback(
    (key: string) => {
      router.push(getFollowingTabPath(key))
    },
    [router]
  )

  if (
    combo.isLoading ||
    topic.isLoading ||
    people.isLoading ||
    article.isLoading
  )
    return <SectionLoading />

  const COMBO_LIST = combo.items
  const TOPIC_LIST = topic.items
  const PEOPLE_LIST = people.items
  const ARTICLE_LIST = article.items

  return (
    <SectionWrapper>
      <TopicsSection>
        <div>
          <SectionTitle text="你關注的議題" />
          <SectionDescription text="從「人物 ✕ 議題」組合與「議題」，查看你關注的議事脈絡" />
        </div>
        <TopicCardContainer>
          <FollowingComboCard
            type={FollowingComboCard.Type.COMBO}
            count={combo.total}
            followingInfos={COMBO_LIST}
          />
          <FollowingComboCard
            type={FollowingComboCard.Type.TOPIC}
            count={topic.total}
            followingInfos={TOPIC_LIST}
          />
        </TopicCardContainer>
      </TopicsSection>
      <PeopleSection>
        <div>
          <SectionTitle text="你追蹤的人" />
          <SectionDescription text="查看你關注的立委與議員" />
        </div>
        <FollowingPeopleCardWrapper $isEmpty={PEOPLE_LIST.length === 0}>
          {PEOPLE_LIST.length === 0 ? (
            <EmptyState>
              <EmptyStateText text="你還沒有追蹤任何立委或議員" />
              <EmptyStateLinkContainer>
                <EmptyStateText text="前往" />
                <EmptyStateLink href="/">首頁</EmptyStateLink>
                <EmptyStateText text="探索更多內容" />
              </EmptyStateLinkContainer>
            </EmptyState>
          ) : (
            <>
              {PEOPLE_LIST.map((people) => {
                const type =
                  people.type === 'councilor'
                    ? FollowingPeopleCard.Type.COUNCILOR
                    : FollowingPeopleCard.Type.LEGISLATOR
                return (
                  <React.Fragment key={people.id}>
                    <TabletAndBelow>
                      <FollowingPeopleCard
                        {...people}
                        type={type}
                        size={FollowingPeopleCard.Size.S}
                      />
                    </TabletAndBelow>
                    <DesktopAndAbove>
                      <FollowingPeopleCard
                        {...people}
                        type={type}
                        size={FollowingPeopleCard.Size.L}
                      />
                    </DesktopAndAbove>
                  </React.Fragment>
                )
              })}
            </>
          )}
        </FollowingPeopleCardWrapper>
        {PEOPLE_LIST.length >= PEOPLE_PREVIEW_SIZE && (
          <MoreButtonContainer>
            <MoreButton
              text="查看全部"
              type={PillButton.Type.SECONDARY}
              size={PillButton.Size.L}
              style={PillButton.Style.DARK}
              onClick={() => goToTab(FOLLOWING_TAB.PEOPLE)}
            />
          </MoreButtonContainer>
        )}
      </PeopleSection>
      <SpeechSection>
        <div>
          <SectionTitle text="你保存的議事資料" />
          <SectionDescription text="查看你關注的發言全文與議案" />
        </div>
        <FollowingArticleSection>
          {ARTICLE_LIST.length === 0 ? (
            <EmptyState>
              <EmptyStateText text="你還沒有追蹤任何發言全文或議案" />
              <EmptyStateLinkContainer>
                <EmptyStateText text="前往" />
                <EmptyStateLink href="/">首頁</EmptyStateLink>
                <EmptyStateText text="探索更多內容" />
              </EmptyStateLinkContainer>
            </EmptyState>
          ) : (
            <>
              <FollowingArticleCardWrapper>
                {ARTICLE_LIST.map((article, index) =>
                  // only show the third article on desktop and above
                  index < 2 ? (
                    <FollowingArticleCard key={article.id} {...article} />
                  ) : (
                    <DesktopAndAbove key={article.id}>
                      <FollowingArticleCard {...article} />
                    </DesktopAndAbove>
                  )
                )}
              </FollowingArticleCardWrapper>
              {ARTICLE_LIST.length >= ARTICLE_PREVIEW_SIZE && (
                <MoreButtonContainer>
                  <MoreButton
                    text="查看全部發言"
                    type={PillButton.Type.SECONDARY}
                    size={PillButton.Size.L}
                    style={PillButton.Style.DARK}
                    onClick={() => goToTab(FOLLOWING_TAB.SPEECH)}
                  />
                  <MoreButton
                    text="查看全部議案"
                    type={PillButton.Type.SECONDARY}
                    size={PillButton.Size.L}
                    style={PillButton.Style.DARK}
                    onClick={() => goToTab(FOLLOWING_TAB.BILL)}
                  />
                </MoreButtonContainer>
              )}
            </>
          )}
        </FollowingArticleSection>
      </SpeechSection>
    </SectionWrapper>
  )
}
