'use client'
import React from 'react'
import styled from 'styled-components'
// @twreporter
import { Bookmark } from '@twreporter/react-components/lib/icon'
import { colorGrayscale } from '@twreporter/core/lib/constants/color'
// components
import CustomPillButton from '@/components/button/pill-button'
// hooks
import { useFollow, type FollowTarget } from '@/hooks/use-follow'

const releaseBranch = process.env.NEXT_PUBLIC_RELEASE_BRANCH

const PillButton = styled(CustomPillButton)`
  width: 40px;
  padding: 8px !important;
`

// Labelled buttons sit on white list blocks, so match that background. The
// doubled selector outranks the base button's `!important` gray rules.
const LabelledPillButton = styled(CustomPillButton)`
  && {
    background-color: ${colorGrayscale.white} !important;
  }
  &&:hover {
    background-color: ${colorGrayscale.white} !important;
  }
`

type FollowPillButtonProps = {
  target: FollowTarget
  /** Shows a text label next to the icon. Icon-only when omitted. */
  text?: string
  /** Label once followed. Falls back to `text`. */
  followingText?: string
  className?: string
}

/** Pill button that follows / unfollows the given target. */
const FollowPillButton: React.FC<FollowPillButtonProps> = ({
  target,
  text,
  followingText,
  className,
}) => {
  const { isFollowing, isDisabled, toggle } = useFollow(target)
  const Button = text ? LabelledPillButton : PillButton
  return (
    <Button
      className={className}
      text={isFollowing ? followingText ?? text : text}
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
