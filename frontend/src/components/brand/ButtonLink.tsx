import type { MouseEvent, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../ui/Button'
import type { ButtonVariant } from '../ui/Button'
import { isPlainLeftClick } from '../../utils/isPlainLeftClick'

interface Props {
  readonly to: string
  readonly children: ReactNode
  readonly variant?: ButtonVariant
  readonly size?: 'sm' | 'md' | 'lg'
  readonly fullWidth?: boolean
  readonly rightIcon?: ReactNode
}

/**
 * An in-app link styled as a brand button. It keeps a real href (new tab,
 * copy link) and takes over plain left clicks so navigation stays in the SPA.
 */
export function ButtonLink({ to, children, variant = 'primary', size, fullWidth, rightIcon }: Props) {
  const navigate = useNavigate()

  const handleClick = (e: MouseEvent<HTMLElement>) => {
    if (e.defaultPrevented || !isPlainLeftClick(e)) return
    e.preventDefault()
    navigate(to)
  }

  return (
    <Button href={to} variant={variant} size={size} fullWidth={fullWidth} rightIcon={rightIcon} onClick={handleClick}>
      {children}
    </Button>
  )
}
