'use client'
import React from 'react'
import styled from 'styled-components'
// @twreporter
import { colorGrayscale } from '@twreporter/core/lib/constants/color'
import mq from '@twreporter/core/lib/utils/media-query'
import { H1 } from '@twreporter/react-components/lib/text/headline'
import { IconButton } from '@twreporter/react-components/lib/button'
import { Bookmark } from '@twreporter/react-components/lib/icon'
// hooks
import { useFollow, type FollowTarget } from '@/hooks/use-follow'
// utils
import { notoSerif } from '@/utils/font'

const releaseBranch = process.env.NEXT_PUBLIC_RELEASE_BRANCH

const Wrapper = styled.div`
  display: flex;
  flex-direction: row;
  align-items: baseline;
  gap: 12px;
  ${mq.desktopAndAbove`
    gap: 16px;
  `}
`

const BookmarkButton = styled(IconButton)`
  width: 28px !important;
  height: 28px !important;
  ${mq.desktopAndAbove`
    svg {
      width: 32px !important;
      height: 32px !important;
    }
  `}
`

const PageTitle = styled(H1)`
  color: ${colorGrayscale.gray900};
  font-family: ${notoSerif.style.fontFamily} !important;
`

const FollowButton: React.FC<{ target: FollowTarget }> = ({ target }) => {
  const { isFollowing, isDisabled, toggle } = useFollow(target)
  const icon = (
    <Bookmark
      type={isFollowing ? Bookmark.Type.SAVED : Bookmark.Type.ADD}
      releaseBranch={releaseBranch}
    />
  )
  return (
    <BookmarkButton
      iconComponent={icon}
      disabled={isDisabled}
      onClick={toggle}
      aria-label={isFollowing ? '取消追蹤' : '加入追蹤'}
      aria-pressed={isFollowing}
    />
  )
}

type PageTitleWithFollowProps = {
  title: string
  followTarget?: FollowTarget
}

const PageTitleWithFollow: React.FC<PageTitleWithFollowProps> = ({
  title,
  followTarget,
}) => (
  <Wrapper>
    {followTarget ? <FollowButton target={followTarget} /> : null}
    <PageTitle text={title} />
  </Wrapper>
)

export default PageTitleWithFollow
