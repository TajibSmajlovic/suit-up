import { useMutation } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { AdjustIcon, PreviousIcon, SettingsIcon } from '@/components/icons.tsx'
import { BottomActions } from '@/components/screen.tsx'
import { Button, buttonVariants } from '@/components/ui/button.tsx'
import { savePlanMutation } from '@/data/plan.ts'
import { chooseWardrobeMutation } from '@/data/wardrobes.ts'
import type { Day } from '@/domain/day.ts'
import type { Item } from '@/domain/item.ts'
import { goBack, lookFor, situationFor, withOccasion, type Look, type Plan } from '@/domain/plan.ts'
import { missingSlots } from '@/domain/suggest.ts'
import { WearSummary } from '@/features/history/wear-summary.tsx'
import { ChoicesSheet } from '@/features/outfit/choices-sheet.tsx'
import { FigureRoom } from '@/features/outfit/figure-room.tsx'
import { BareFigure } from '@/features/outfit/figure.tsx'
import { OccasionChoice, OccasionSwipe } from '@/features/outfit/occasion-choice.tsx'
import { OutfitList, type RenderDrawing } from '@/features/outfit/outfit-list.tsx'
import { noteOn, shortNoteOn } from '@/features/outfit/outfit-text.ts'
import { PassingClothes } from '@/features/outfit/passing-clothes.tsx'
import { PieceSheet } from '@/features/outfit/piece-sheet.tsx'
import { WearButton } from '@/features/outfit/wear-button.tsx'
import { ChoosePlace } from '@/features/wardrobe/choose-place.tsx'
import { EmptyWardrobe } from '@/features/wardrobe/empty-wardrobe.tsx'
import { ItemDrawing, ItemPhoto, SmallItemDrawing } from '@/features/wardrobe/item-picture.tsx'
import { WardrobeOptions } from '@/features/wardrobe/wardrobe-options.tsx'
import { DaySwitch } from '@/features/weather/day-switch.tsx'
import { headline } from '@/features/weather/weather-text.ts'
import { WeatherCorner } from '@/features/weather/weather.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

import { useDay } from './-hooks/use-day.ts'
import { useSpin } from './-hooks/use-spin.ts'
import { useWear } from './-hooks/use-wear.ts'

export const Route = createFileRoute('/')({
  head: () => ({ meta: [{ title: pageTitle(copy.today.title) }] }),
  component: TodayScreen,
})

function TodayScreen() {
  const { wardrobes, chosen, allItems, day, request } = useDay()
  const { mutate: chooseWardrobe } = useMutation(chooseWardrobeMutation)
  const { mutate: savePlan } = useMutation(savePlanMutation)
  const [isCardOpen, setIsCardOpen] = useState(false)
  const { plan, conditions, outlook, switched } = day
  const look = lookFor(plan, conditions)
  const dayName = copy.weather.days[nameOf(day)]
  const caption = wardrobes.length > 1 && !switched ? chosen.name : dayName

  return (
    <OccasionSwipe
      chosen={plan.occasion}
      onChoose={(occasion) => savePlan(withOccasion(plan, occasion))}
      // Everything fits between the top of the phone and the navigation, so nothing scrolls.
      className="relative -mt-5.5 -mb-6 flex grow flex-col"
    >
      <h1 className="sr-only">{outlook ? headline(outlook) : copy.today.title}</h1>
      {chosen.place ? (
        <WeatherCorner
          outlook={outlook}
          caption={caption}
          day={switched ? undefined : dayName}
          place={chosen.place.name ?? chosen.name}
          request={request}
          isOpen={isCardOpen}
          onOpenChange={setIsCardOpen}
        >
          {look && <p className="mt-2.5 text-pretty">{noteOn(look, outlook !== undefined)}</p>}
          {switched && (
            <div className="mt-3 w-fit rounded-full bg-background">
              <DaySwitch isTonight={plan.isForTonight} onSwitch={() => savePlan(switched)} />
            </div>
          )}
          {wardrobes.length > 1 && (
            <div className="-mx-3 mt-3">
              <WardrobeOptions
                wardrobes={wardrobes}
                items={allItems}
                chosenId={chosen.id}
                onPress={({ id }) => {
                  setIsCardOpen(false)
                  chooseWardrobe(id)
                }}
              />
            </div>
          )}
        </WeatherCorner>
      ) : (
        <div className="flex flex-col pr-12">
          <ChoosePlace wardrobe={chosen} />
        </div>
      )}
      <SettingsLink />
      {conditions.items.length > 0 ? (
        <Outfit day={day} look={look} onChange={savePlan} />
      ) : (
        <div className="pt-24">
          <EmptyWardrobe />
        </div>
      )}
    </OccasionSwipe>
  )
}

function nameOf({ plan, outlook }: Day): keyof typeof copy.weather.days {
  if (plan.isForTonight) return 'tonight'

  return outlook?.isTomorrow ? 'tomorrow' : 'today'
}

const drawItem: RenderDrawing = (item, className) => (
  <ItemDrawing item={item} className={className} />
)

const drawSmallItem: RenderDrawing = (item, className) => (
  <SmallItemDrawing item={item} className={className} />
)

const showPhoto = ({ photoId }: Item, className: string) =>
  photoId && <ItemPhoto photoId={photoId} className={className} />

type OutfitProps = { day: Day; look: Look | undefined; onChange: (plan: Plan) => void }

/** The row below the figure is the same before and after Suit up, so the figure stays where it is. */
function Outfit({ day: { plan, conditions, outlook }, look, onChange }: OutfitProps) {
  const [isChoosing, setIsChoosing] = useState(false)
  const { spin } = useSpin(look)
  const { worn, today } = useWear()
  const note = look && shortNoteOn(look, outlook !== undefined)
  const previous = look && goBack(plan, look)

  return (
    <>
      {look ? (
        <SuggestedOutfit plan={plan} look={look} onChange={onChange} />
      ) : (
        <BeforeSuitUp plan={plan} conditions={conditions} />
      )}
      <BottomActions>
        <div className="-mt-6 w-full">
          <output
            data-rolling={spin && ''}
            // Accessories that the figure cannot wear scroll behind it.
            className={`reveal relative -mx-6 -mt-2 -mb-1.5 block min-h-8.5 bg-linear-to-t from-background from-75% pt-2 pb-1.5 text-center text-sm ${note?.isWarning ? 'font-semibold' : 'text-muted-foreground'}`}
          >
            {note?.text}
          </output>
          <div className="relative -mx-3 grid grid-cols-[3.5rem_1fr_3.5rem] items-center gap-1 pt-1.5">
            {previous && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={copy.outfit.previous}
                onClick={() => onChange(previous)}
                className="absolute bottom-full left-1 z-2"
              >
                <PreviousIcon />
              </Button>
            )}
            {look && <AdjustButton look={look} onPress={() => setIsChoosing(true)} />}
            <div className="col-start-2">
              <OccasionChoice
                chosen={plan.occasion}
                onChoose={(occasion) => onChange(withOccasion(plan, occasion))}
              />
            </div>
            {look && !outlook?.isTomorrow && <WearButton look={look} today={today} worn={worn} />}
          </div>
        </div>
      </BottomActions>
      {look && (
        <ChoicesSheet
          plan={plan}
          look={look}
          isOpen={isChoosing}
          onOpenChange={setIsChoosing}
          drawing={drawItem}
          onChange={onChange}
        />
      )}
    </>
  )
}

function AdjustButton({ look, onPress }: { look: Look; onPress: () => void }) {
  const { locked, choices } = look.situation
  const adjusted = locked.length + Object.keys(choices).length

  return (
    <Button
      variant="ghost"
      size="stacked"
      aria-label={copy.choices.open(adjusted)}
      onClick={onPress}
      className="relative"
    >
      <AdjustIcon />
      {copy.choices.adjust}
      {adjusted > 0 && (
        <span className="absolute -top-0.5 right-1 grid size-5 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
          {adjusted}
        </span>
      )}
    </Button>
  )
}

type SuggestedOutfitProps = { plan: Plan; look: Look; onChange: (plan: Plan) => void }

function SuggestedOutfit({ plan, look, onChange }: SuggestedOutfitProps) {
  const [opened, setOpened] = useState<Item>()
  const [isOpen, setIsOpen] = useState(false)
  const { spin, stopSpin } = useSpin(look)
  const { today, stats } = useWear()
  const shown = opened ?? look.outfit.base

  return (
    <>
      <OutfitList
        // Another occasion is another outfit, not a change of this one.
        key={plan.occasion}
        look={look}
        spin={spin}
        onStopped={stopSpin}
        drawing={drawSmallItem}
        focus={opened && { item: opened, isOn: isOpen }}
        onPress={(item) => {
          setOpened(item)
          setIsOpen(true)
        }}
      />
      <PieceSheet
        plan={plan}
        look={look}
        // It is there before the first tap, because a sheet that starts open does not slide in.
        item={shown}
        wear={<WearSummary stats={stats.get(shown.id)} today={today} />}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        drawing={drawItem}
        photo={showPhoto}
        link={
          <Link
            to="/wardrobe/$itemId"
            params={{ itemId: shown.id }}
            search={{ from: 'today' }}
            className={buttonVariants({ variant: 'ghost' })}
          >
            {copy.outfit.openItem}
          </Link>
        }
        onReplace={setOpened}
        onChange={onChange}
      />
    </>
  )
}

/** The figure waits where the outfit will be, so nothing jumps when the clothes come. */
function BeforeSuitUp({ plan, conditions }: Pick<Day, 'plan' | 'conditions'>) {
  const situation = situationFor(plan, conditions)
  const missing = missingSlots(situation)
  const isReady = missing.length === 0

  return (
    <>
      <FigureRoom>
        {(height) => (
          <>
            <PassingClothes situation={situation} figureHeight={height} drawing={drawSmallItem} />
            <BareFigure height={height} hasBowTie={isReady} />
          </>
        )}
      </FigureRoom>
      {!isReady && (
        <div className="mt-2 flex flex-col items-center gap-2 text-center">
          <p className="text-pretty">
            {copy.today.missing(
              missing.map((slot) => copy.outfit.parts[slot]),
              copy.occasionsInText[plan.occasion],
            )}
          </p>
          <Link to="/add" className={buttonVariants()}>
            {copy.wardrobe.empty.action}
          </Link>
        </div>
      )}
    </>
  )
}

function SettingsLink() {
  return (
    <Link
      to="/settings"
      aria-label={copy.today.openSettings}
      className={buttonVariants({
        variant: 'ghost',
        size: 'icon',
        className: 'opens-last absolute top-0 -right-3 z-2',
      })}
    >
      <SettingsIcon />
    </Link>
  )
}
