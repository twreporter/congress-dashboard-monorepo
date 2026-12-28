'use client'
import React from 'react'
import styled from 'styled-components'
// @twreporter
import { Bookmark } from '@twreporter/react-components/lib/icon'
import { colorGrayscale } from '@twreporter/core/lib/constants/color'
import { PillButton as ReporterPillButton } from '@twreporter/react-components/lib/button'
// components
import CustomPillButton from '@/components/button/pill-button'
// hooks
import { useFollow, type FollowTarget } from '@/hooks/use-follow'

const releaseBranch = process.env.NEXT_PUBLIC_RELEASE_BRANCH

const StyledCircleButton = styled.button`
  width: 40px;
  height: 40px;
  padding: 7px;
  border-radius: 40px;
  border: 1px solid ${colorGrayscale.gray600} !important;
  pointer-events: auto;
  cursor: pointer;
  color: ${colorGrayscale.gray600} !important;
  border-color: ${colorGrayscale.gray600} !important;
  background-color: ${colorGrayscale.gray100} !important;
  svg {
    background-color: ${colorGrayscale.gray600} !important;
  }
  &:hover {
    color: ${colorGrayscale.gray800} !important;
    border-color: ${colorGrayscale.gray800} !important;
    background-color: ${colorGrayscale.gray100} !important;
    svg {
      background-color: ${colorGrayscale.gray800} !important;
    }
  }
`

type CircleButtonProps = {
  isFollowing: boolean
  disabled?: boolean
  className?: string
  onClick: () => void
}

const CircleButton: React.FC<CircleButtonProps> = ({
  isFollowing,
  disabled,
  className,
  onClick,
}) => {
  return (
    <StyledCircleButton
      type="button"
      className={className}
      disabled={disabled}
      onClick={onClick}
      aria-pressed={isFollowing}
      aria-label={isFollowing ? '取消追蹤' : '加入追蹤'}
    >
      <Bookmark
        type={isFollowing ? Bookmark.Type.SAVED : Bookmark.Type.ADD}
        releaseBranch={releaseBranch}
      />
    </StyledCircleButton>
  )
}

// Labelled buttons sit on white list blocks, so match that background. The
// doubled selector outranks the base button's `!important` gray rules.
const LabelledPillButton = styled(CustomPillButton)`
  height: auto;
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
  size?: ReporterPillButton.Size
}

/** Pill button that follows / unfollows the given target. */
const FollowPillButton: React.FC<FollowPillButtonProps> = ({
  target,
  text,
  followingText,
  className,
  size = ReporterPillButton.Size.S,
}: FollowPillButtonProps) => {
  const { isFollowing, isDisabled, toggle } = useFollow(target)
  if (!text) {
    return (
      <CircleButton
        className={className}
        isFollowing={isFollowing}
        disabled={isDisabled}
        onClick={toggle}
      />
    )
  }
  return (
    <LabelledPillButton
      size={size}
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
