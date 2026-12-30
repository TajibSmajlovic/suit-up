import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button.tsx'
import { Sheet } from '@/components/ui/sheet.tsx'
import { findThisPlace, placesQuery, type FoundPlace } from '@/data/places.ts'
import type { Place } from '@/domain/place.ts'
import { copy } from '@/lib/copy.ts'

const NOTE = 'mt-4 block text-pretty'

type PlaceSheetProps = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onChoose: (place: Place) => void
}

export function PlaceSheet({ isOpen, onOpenChange, onChoose }: PlaceSheetProps) {
  function choose(place: Place) {
    onOpenChange(false)
    onChoose(place)
  }

  return (
    <Sheet
      title={copy.places.title}
      text={copy.places.text}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isTall
    >
      <PlaceSearch onChoose={choose} />
    </Sheet>
  )
}

function PlaceSearch({ onChoose }: Pick<PlaceSheetProps, 'onChoose'>) {
  const [text, setText] = useState('')
  const name = text.trim()

  return (
    <>
      <input
        type="search"
        aria-label={copy.places.town}
        placeholder={copy.places.town}
        value={text}
        autoComplete="off"
        enterKeyHint="search"
        onChange={(event) => setText(event.target.value)}
        className="h-12 w-full rounded-2xl border border-input bg-card px-4 placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
      />
      {name === '' ? (
        <ThisPlace onChoose={onChoose} />
      ) : (
        <Results name={name} onChoose={onChoose} />
      )}
    </>
  )
}

function ThisPlace({ onChoose }: Pick<PlaceSheetProps, 'onChoose'>) {
  const [state, setState] = useState<'start' | 'asking' | 'refused'>('start')
  const isShown = useRef(false)

  useEffect(() => {
    isShown.current = true

    return () => {
      isShown.current = false
    }
  }, [])

  async function ask() {
    setState('asking')
    const place = await findThisPlace()
    // The phone can take long, and the sheet may be closed or a town typed in by then.
    if (!isShown.current) return

    if (place) onChoose(place)
    else setState('refused')
  }

  return (
    <>
      <Button
        variant="secondary"
        disabled={state === 'asking'}
        onClick={() => void ask()}
        className="mt-3 w-full"
      >
        {state === 'asking' ? copy.places.asking : copy.places.here}
      </Button>
      {state === 'refused' && <Problem>{copy.places.refused}</Problem>}
    </>
  )
}

type ResultsProps = Pick<PlaceSheetProps, 'onChoose'> & { name: string }

function Results({ name, onChoose }: ResultsProps) {
  const { data: found, isError, isFetching, refetch } = useQuery(placesQuery(name))

  if (isError) {
    return (
      <>
        <Problem>{copy.places.failed}</Problem>
        <Button variant="secondary" onClick={() => void refetch()} className="mt-3">
          {copy.error.action}
        </Button>
      </>
    )
  }
  if (!found) return isFetching && <Note>{copy.places.searching}</Note>
  if (found.length === 0) return <Note>{copy.places.none}</Note>

  return (
    <ul className="-mx-2 mt-3 flex flex-col gap-2">
      {found.map((result) => (
        <li key={result.id}>
          <Result {...result} onChoose={onChoose} />
        </li>
      ))}
    </ul>
  )
}

function Result({ place, region, onChoose }: FoundPlace & Pick<PlaceSheetProps, 'onChoose'>) {
  return (
    <button
      type="button"
      onClick={() => onChoose(place)}
      className="min-h-16 w-full press rounded-3xl bg-card px-5 py-2.5 text-left"
    >
      <span className="block font-semibold">{place.name}</span>
      <span className="block text-sm text-muted-foreground">{region}</span>
    </button>
  )
}

function Note({ children }: { children: ReactNode }) {
  return <output className={NOTE}>{children}</output>
}

function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className={NOTE}>
      {children}
    </p>
  )
}
