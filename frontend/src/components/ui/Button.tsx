import { forwardRef } from 'react'
import { Button as VcsButton } from '@shehandon/vcs-ui'
import type { ButtonProps as VcsButtonProps } from '@shehandon/vcs-ui'
import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'danger'

/** Brand variant (spec §1.4) → vcs-ui variant. */
const VCS_VARIANT: Readonly<Record<ButtonVariant, NonNullable<VcsButtonProps['variant']>>> = {
  primary: 'primary', // solid accent: espresso on light surfaces, champagne on dark
  secondary: 'outline', // 1px accent outline
  tertiary: 'ghost', // text link; the champagne underline comes from Button.module.css
  danger: 'danger',
}

export interface ButtonProps extends Omit<VcsButtonProps, 'variant'> {
  readonly variant?: ButtonVariant
}

export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  function Button({ variant = 'primary', className, ...rest }, ref) {
    const classes = [styles.button, variant === 'tertiary' ? styles.tertiary : undefined, className]
      .filter(Boolean)
      .join(' ')
    return <VcsButton ref={ref} variant={VCS_VARIANT[variant]} className={classes} {...rest} />
  },
)
