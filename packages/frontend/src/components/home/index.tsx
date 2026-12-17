'use client'
import React, { type FC } from 'react'
import styled from 'styled-components'
// @twreporter
import mq from '@twreporter/core/lib/utils/media-query'
import { colorGrayscale } from '@twreporter/core/lib/constants/color'
// components
import Open from '@/components/open'
import RecentFocus from '@/components/home/components/recent-focus'
import Activities from '@/components/home/components/activities'
import UnitEntrance from '@/components/home/components/unit-entrance'
// type
import type { EditorSelect } from '@/types/editor-pick'
import type {
  HomePeople,
  HomeRecentFocus,
  HomeUnitEntrance,
} from '@/types/home'

const Container = styled.div`
  display: flex;
  flex-direction: column;
  background-color: ${colorGrayscale.gray100};
`

const StyledOpen = styled(Open)`
  padding: 56px 24px;
  ${mq.tabletOnly`
    padding: 72px 0;
  `}
  ${mq.desktopAndAbove`
    padding: 88px 0;
  `}
`

const Content = styled.div`
  display: flex;
  flex-direction: column;
  padding: 32px 24px 80px 24px;
  width: 100%;
  gap: 48px;
  ${mq.tabletOnly`
    padding: 32px 32px 80px 32px;
    gap: 56px;
  `}
  ${mq.desktopAndAbove`
    padding: 48px 0 120px 0;
    width: 928px;
    margin: 0 auto;
    gap: 72px;
  `}
`

type HomeProps = {
  selecteds?: EditorSelect[]
  recentFocus: HomeRecentFocus
  people: HomePeople[]
  unitEntrance: HomeUnitEntrance
}

export const Home: FC<HomeProps> = ({
  selecteds,
  recentFocus,
  people,
  unitEntrance,
}) => {
  return (
    <Container>
      <StyledOpen selecteds={selecteds} />
      <Content>
        <RecentFocus
          congressTopics={recentFocus.congress}
          councilTopics={recentFocus.council}
        />
        <Activities people={people} />
        <UnitEntrance
          legislativeTerm={unitEntrance.legislativeTerm}
          councils={unitEntrance.councils}
        />
      </Content>
    </Container>
  )
}

export default Home
