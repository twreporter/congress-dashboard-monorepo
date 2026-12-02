'use client'
import React, { type FC } from 'react'
import styled from 'styled-components'
import Link from 'next/link'
// @twreporter
import { colorGrayscale } from '@twreporter/core/lib/constants/color'
import mq from '@twreporter/core/lib/utils/media-query'
import { P1 } from '@twreporter/react-components/lib/text/paragraph'

const Container = styled.div`
  margin-top: 160px;
  margin-bottom: 160px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  ${mq.desktopAndAbove`
    margin-top: 200px;
    margin-bottom: 200px;
  `}
`

const Text = styled(P1)`
  color: ${colorGrayscale.gray700};
`
const LinkContainer = styled.div`
  display: flex;
  flex-direction: row;
`

const StyledLink = styled(Link)`
  color: ${colorGrayscale.gray700};
  text-decoration: underline;
`

type EmptyStateProps = {
  emptyType: string
}
export const EmptyState: FC<EmptyStateProps> = ({ emptyType }) => (
  <Container>
    <Text text={`你還沒有追蹤任何${emptyType}`} />
    <LinkContainer>
      <Text text="前往" />
      <StyledLink href="/">首頁</StyledLink>
      <Text text="探索更多內容" />
    </LinkContainer>
  </Container>
)
