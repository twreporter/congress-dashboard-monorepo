'use client'
import React, { type FC } from 'react'
import styled from 'styled-components'
// @twreporter
import { colorGrayscale } from '@twreporter/core/lib/constants/color'
import { H4 } from '@twreporter/react-components/lib/text/headline'
import { P1 } from '@twreporter/react-components/lib/text/paragraph'
import {
  CITY_LABEL,
  type City,
} from '@twreporter/congress-dashboard-shared/lib/constants/city'
// components
import CongressCard from '@/components/home/components/unit-entrance/congress-card'
import CouncilCard from '@/components/home/components/unit-entrance/council-card'
// types
import type { HomeCouncilEntrance } from '@/types/home'

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`

const TitleAndDescription = styled.div`
  display: flex;
  flex-direction: column;
`

const Title = styled(H4)`
  color: ${colorGrayscale.gray800};
`

const Description = styled(P1)`
  color: ${colorGrayscale.gray700};
`

const ListContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`

type UnitEntranceProps = {
  legislativeTerm?: number
  councils: HomeCouncilEntrance[]
}

const UnitEntrance: FC<UnitEntranceProps> = ({ legislativeTerm, councils }) => {
  const councilData = councils.map(({ city, term, link, isExternal }) => ({
    title: `${CITY_LABEL[city as City]}議會`,
    description: `第 ${term} 屆`,
    link,
    isExternal,
  }))
  return (
    <Container>
      <TitleAndDescription>
        <Title text="立法院與縣市議會問政專輯" />
        <Description text="進入立法院或縣市議會首頁，查看議題、人物與發言紀錄" />
      </TitleAndDescription>
      <ListContainer>
        <CongressCard latestTerm={legislativeTerm} />
        <CouncilCard
          councilCount={councilData.length}
          councilData={councilData}
        />
      </ListContainer>
    </Container>
  )
}

export default UnitEntrance
