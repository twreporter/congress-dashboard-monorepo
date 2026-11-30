'use client'
import React from 'react'
import styled from 'styled-components'
// @twreporter
import { Bookmark } from '@twreporter/react-components/lib/icon'
// components
import CustomPillButton from '@/components/button/pill-button'
// hooks
import { useFollow, type FollowTarget } from '@/hooks/use-follow'

const releaseBranch = process.env.NEXT_PUBLIC_RELEASE_BRANCH

const PillButton = styled(CustomPillButton)`
  width: 40px;
  padding: 8px !important;
`

type FollowPillButtonProps = {
  target: FollowTarget
}

/** Icon-only pill button that follows / unfollows the given target. */
const FollowPillButton: React.FC<FollowPillButtonProps> = ({ target }) => {
  const { isFollowing, isPending, toggle } = useFollow(target)
  return (
    <PillButton
      onClick={toggle}
      disabled={isPending}
      leftIconComponent={
        <Bookmark
          type={isFollowing ? Bookmark.Type.SAVED : Bookmark.Type.ADD}
          releaseBranch={releaseBranch}
        />
      }
    />
  )
}

export default FollowPillButton
