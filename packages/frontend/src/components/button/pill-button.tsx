'use client'
import React from 'react'
import styled from 'styled-components'
// @twreporter
import { PillButton } from '@twreporter/react-components/lib/button'
import { colorGrayscale } from '@twreporter/core/lib/constants/color'

const GrayPillButton = styled(PillButton)<{
  $disabled?: boolean
  $isLoading?: boolean
}>`
  height: 40px;
  border-width: 1px !important;
  ${(props) =>
    props.$disabled || props.$isLoading
      ? `
    color: ${colorGrayscale.gray400} !important;
    border-color: ${colorGrayscale.gray400} !important;
    background-color: ${colorGrayscale.gray100} !important;
    svg {
      background-color: ${colorGrayscale.gray400} !important;
    }
    cursor: not-allowed !important;
    pointer-events: 'none';
    `
      : `
    pointer-events: auto;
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
    `}
`

export type CustomPillButtonProps = {
  text?: string
  leftIconComponent?: React.ReactNode
  rightIconComponent?: React.ReactNode
  disabled?: boolean
  isLoading?: boolean
  onClick?: () => void
  className?: string
  // The underlying element is a div, so button semantics are opt-in.
  role?: React.AriaRole
  tabIndex?: number
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>
  'aria-label'?: string
  'aria-pressed'?: boolean
  'aria-disabled'?: boolean
  size?: PillButton.Size
}
const CustomPillButton: React.FC<CustomPillButtonProps> = ({
  text = '',
  leftIconComponent = null,
  rightIconComponent = null,
  disabled = false,
  isLoading = false,
  onClick = () => {},
  className,
  role,
  tabIndex,
  onKeyDown,
  size = PillButton.Size.L,
  'aria-label': ariaLabel,
  'aria-pressed': ariaPressed,
  'aria-disabled': ariaDisabled,
}) => {
  return (
    <GrayPillButton
      className={className}
      role={role}
      tabIndex={tabIndex}
      onKeyDown={onKeyDown}
      aria-label={ariaLabel}
      aria-pressed={ariaPressed}
      aria-disabled={ariaDisabled}
      onClick={onClick}
      $disabled={disabled}
      $isLoading={isLoading}
      disabled={disabled}
      loading={isLoading}
      text={text}
      leftIconComponent={leftIconComponent}
      rightIconComponent={rightIconComponent}
      size={size}
      type={PillButton.Type.SECONDARY}
      style={PillButton.Style.DARK}
    />
  )
}

export default CustomPillButton
