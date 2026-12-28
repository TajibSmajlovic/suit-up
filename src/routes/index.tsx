import { useMutation } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { SlidersIcon } from '@/components/icons.tsx'
import { Screen } from '@/components/screen.tsx'
import { Button, buttonVariants } from '@/components/ui/button.tsx'
import { savePlanMutation } from '@/data/plan.ts'
import { chooseWardrobeMutation, saveWardrobeMutation } from '@/data/wardrobes.ts'
import type { Day } from '@/domain/day.ts'
import type { Item } from '@/domain/item.ts'
import {
  lookFor,
  situationFor,
  unlockAll,
  withOccasion,
  type Look,
  type Plan,
} from '@/domain/plan.ts'
import { missingSlots } from '@/domain/suggest.ts'
import type { Wardrobe } from '@/domain/wardrobe.ts'
import { ChoicesSheet } from '@/features/outfit/choices-sheet.tsx'
import { OccasionChoice } from '@/features/outfit/occasion-choice.tsx'
import { OutfitList, type RenderDrawing } from '@/features/outfit/outfit-list.tsx'
import { noteOn } from '@/features/outfit/outfit-text.ts'
import { PieceSheet } from '@/features/outfit/piece-sheet.tsx'
import { ItemDrawing } from '@/features/wardrobe/item-picture.tsx'
import { PlaceSheet } from '@/features/wardrobe/place-sheet.tsx'
import { WardrobeSwitch } from '@/features/wardrobe/wardrobe-switch.tsx'
import { headline } from '@/features/weather/weather-text.ts'
import { WeatherDetails } from '@/features/weather/weather.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

import { useDay } from './-use-day.ts'

export const Route = createFileRoute('/')({
  head: () => ({ meta: [{ title: pageTitle(copy.today.title) }] }),
  component: TodayScreen,
})

function TodayScreen() {
  const { wardrobes, chosen, allItems, day, request } = useDay()
  const { mutate: chooseWardrobe } = useMutation(chooseWardrobeMutation)
  const { mutate: savePlan } = useMutation(savePlanMutation)
  const { plan, conditions, outlook, switched } = day

  return (
    <Screen title={outlook ? headline(outlook) : copy.today.title} action={<SettingsLink />}>
      {chosen.place ? (
        <WeatherDetails
          outlook={outlook}
          isTonight={plan.isForTonight}
          place={chosen.place.name ?? chosen.name}
          request={request}
        />
      ) : (
        <ChoosePlace wardrobe={chosen} />
      )}
      {switched && (
        <Button variant="secondary" onClick={() => savePlan(switched)} className="mt-3">
          {plan.isForTonight ? copy.weather.getReady : copy.weather.goOut}
        </Button>
      )}
      {wardrobes.length > 1 && (
        <div className="mt-3 text-section">
          <WardrobeSwitch
            wardrobes={wardrobes}
            chosen={chosen}
            items={allItems}
            onChoose={chooseWardrobe}
          />
        </div>
      )}
      {conditions.items.length === 0 ? (
        <Missing text={copy.today.emptyWardrobe} />
      ) : (
        <Outfit day={day} onChange={savePlan} />
      )}
    </Screen>
  )
}

const drawItem: RenderDrawing = (item, className) => (
  <ItemDrawing item={item} className={className} />
)

type OutfitProps = { day: Day; onChange: (plan: Plan) => void }

function Outfit({ day: { plan, conditions, outlook }, onChange }: OutfitProps) {
  const [isChoosing, setIsChoosing] = useState(false)
  const look = lookFor(plan, conditions)
  const choices = look ? Object.keys(look.situation.choices).length : 0

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <OccasionChoice
          chosen={plan.occasion}
          onChoose={(occasion) => onChange(withOccasion(plan, occasion))}
        />
        {look && (
          <Button variant="secondary" onClick={() => setIsChoosing(true)} className="px-4">
            {copy.choices.open(choices)}
          </Button>
        )}
      </div>
      {look ? (
        <>
          <output className="mt-2 block text-pretty wrap-anywhere">
            {noteOn(look, outlook !== undefined)}
          </output>
          <WornOutfit plan={plan} look={look} onChange={onChange} />
          <ChoicesSheet
            plan={plan}
            look={look}
            isOpen={isChoosing}
            onOpenChange={setIsChoosing}
            drawing={drawItem}
            onChange={onChange}
          />
        </>
      ) : (
        <BeforeSuitUp plan={plan} conditions={conditions} />
      )}
    </>
  )
}

type WornOutfitProps = { plan: Plan; look: Look; onChange: (plan: Plan) => void }

function WornOutfit({ plan, look, onChange }: WornOutfitProps) {
  const [opened, setOpened] = useState<Item>()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <OutfitList
        // Another occasion is another outfit, not a change of this one.
        key={plan.occasion}
        look={look}
        drawing={drawItem}
        onPress={(item) => {
          setOpened(item)
          setIsOpen(true)
        }}
      />
      {look.situation.locked.length > 0 && (
        <Button variant="secondary" onClick={() => onChange(unlockAll(plan))} className="mt-6">
          {copy.outfit.unlockAll}
        </Button>
      )}
      {opened && (
        <PieceSheet
          plan={plan}
          look={look}
          item={opened}
          isOpen={isOpen}
          onOpenChange={setIsOpen}
          drawing={drawItem}
          link={
            <Link
              to="/wardrobe/$itemId"
              params={{ itemId: opened.id }}
              className={buttonVariants({ variant: 'ghost' })}
            >
              {copy.outfit.openItem}
            </Link>
          }
          onReplace={setOpened}
          onChange={onChange}
        />
      )}
    </>
  )
}

function BeforeSuitUp({ plan, conditions }: Pick<Day, 'plan' | 'conditions'>) {
  const occasion = copy.occasionsInText[plan.occasion]
  const missing = missingSlots(situationFor(plan, conditions))
  if (missing.length === 0) {
    return <p className="mt-6 text-muted-foreground">{copy.today.beforeSuitUp(occasion)}</p>
  }

  return (
    <Missing
      text={copy.today.missing(
        missing.map((slot) => copy.outfit.parts[slot]),
        occasion,
      )}
    />
  )
}

function Missing({ text }: { text: string }) {
  return (
    <>
      <p className="mt-6 text-pretty text-muted-foreground">{text}</p>
      <Link to="/add" className={buttonVariants({ className: 'mt-4' })}>
        {copy.wardrobe.empty.action}
      </Link>
    </>
  )
}

function ChoosePlace({ wardrobe }: { wardrobe: Wardrobe }) {
  const [isChoosing, setIsChoosing] = useState(false)
  const { mutate, isPending } = useMutation(saveWardrobeMutation)

  return (
    <>
      <p className="mt-0.5 text-pretty wrap-anywhere text-muted-foreground">
        {copy.today.noPlace(wardrobe.name)}
      </p>
      <Button
        variant="secondary"
        disabled={isPending}
        onClick={() => setIsChoosing(true)}
        className="mt-3"
      >
        {copy.today.choosePlace}
      </Button>
      <PlaceSheet
        isOpen={isChoosing}
        onOpenChange={setIsChoosing}
        onChoose={(place) => mutate({ wardrobe: { ...wardrobe, place } })}
      />
    </>
  )
}

function SettingsLink() {
  return (
    <Link
      to="/settings"
      aria-label={copy.today.openSettings}
      className={buttonVariants({ variant: 'ghost', size: 'icon', className: '-mt-1.5 -mr-3' })}
    >
      <SlidersIcon />
    </Link>
  )
}
