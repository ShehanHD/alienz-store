import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Stack } from '@shehandon/vcs-ui'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { Input } from '../ui/Input'
import { SEARCH_MAX } from './shopFilters'

interface Props {
  readonly open: boolean
  readonly onClose: () => void
}

/** Asks for words to search the shop for, then opens the shop page with the results. */
export function SearchDialog({ open, onClose }: Props) {
  const navigate = useNavigate()
  const [text, setText] = useState('')

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const search = text.trim()
    if (!search) return
    navigate(`/shop?${new URLSearchParams({ search }).toString()}`)
    setText('')
    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} title="Search">
      <Stack as="form" role="search" direction="column" gap="4" onSubmit={handleSubmit}>
        <Input
          label="What are you looking for?"
          type="search"
          placeholder="Hoodie, black, skirt…"
          value={text}
          maxLength={SEARCH_MAX}
          autoFocus
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit">Search</Button>
      </Stack>
    </Dialog>
  )
}
