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
  const { isFollowing, isDisabled, toggle } = useFollow(target)
  return (
    <PillButton
      role="button"
      tabIndex={isDisabled ? -1 : 0}
      aria-label={isFollowing ? '取消追蹤' : '加入追蹤'}
      aria-pressed={isFollowing}
      aria-disabled={isDisabled}
      onClick={toggle}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          toggle()
        }
      }}
      disabled={isDisabled}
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
