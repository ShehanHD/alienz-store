import styles from './ColorSwatches.module.css'

export interface SwatchColor {
  readonly name: string
  /** From the API; colours without one get a neutral swatch. */
  readonly hex?: string
}

interface Props {
  /** Accessible name of the group, e.g. "Colour". */
  readonly label: string
  readonly colors: readonly SwatchColor[]
  readonly value: readonly string[]
  readonly onChange: (value: string[]) => void
  /** single: at most one colour. multiple: any number. */
  readonly mode?: 'single' | 'multiple'
  /** Single mode: a second click on the selected colour clears it. Pass false for a required choice. */
  readonly deselectable?: boolean
}

/** Colour toggles showing a swatch and the colour name (vcs-ui Chips has no swatch slot). */
export function ColorSwatches({ label, colors, value, onChange, mode = 'multiple', deselectable = true }: Props) {
  const toggle = (name: string) => {
    const selected = value.includes(name)
    if (mode === 'multiple') {
      onChange(selected ? value.filter((v) => v !== name) : [...value, name])
      return
    }
    if (selected && !deselectable) return
    onChange(selected ? [] : [name])
  }

  return (
    <div role="group" aria-label={label} className={styles.group}>
      {colors.map((color) => (
        <button
          key={color.name}
          type="button"
          aria-pressed={value.includes(color.name)}
          onClick={() => toggle(color.name)}
          className={styles.swatch}
        >
          {/* The hex is data from the API, so it is the one inline colour. */}
          <span className={styles.dot} style={color.hex ? { backgroundColor: color.hex } : undefined} aria-hidden="true" />
          <span>{color.name}</span>
        </button>
      ))}
    </div>
  )
}
