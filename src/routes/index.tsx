import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { AdjustIcon, CheckMark, PreviousIcon, SlidersIcon } from '@/components/icons.tsx'
import { BottomActions, Screen } from '@/components/screen.tsx'
import { Button, buttonVariants } from '@/components/ui/button.tsx'
import { lastBackupQuery } from '@/data/backup.ts'
import { savePlanMutation } from '@/data/plan.ts'
import { chooseWardrobeMutation, saveWardrobeMutation } from '@/data/wardrobes.ts'
import { deleteWornMutation, saveWornMutation, wornQuery } from '@/data/worn.ts'
import { needsBackup } from '@/domain/backup-reminder.ts'
import type { Day } from '@/domain/day.ts'
import type { Item } from '@/domain/item.ts'
import { goBack, lookFor, situationFor, withOccasion, type Look, type Plan } from '@/domain/plan.ts'
import { missingSlots } from '@/domain/suggest.ts'
import type { Wardrobe } from '@/domain/wardrobe.ts'
import { isWornOn, lastWornOn, wornOutfitOf, type WornOutfit } from '@/domain/worn.ts'
import { ChoicesSheet } from '@/features/outfit/choices-sheet.tsx'
import { FigureRoom } from '@/features/outfit/figure-room.tsx'
import { BareFigure } from '@/features/outfit/figure.tsx'
import { OccasionChoice } from '@/features/outfit/occasion-choice.tsx'
import { OutfitList, type RenderDrawing } from '@/features/outfit/outfit-list.tsx'
import { noteOn } from '@/features/outfit/outfit-text.ts'
import { PassingClothes } from '@/features/outfit/passing-clothes.tsx'
import { PieceSheet } from '@/features/outfit/piece-sheet.tsx'
import { EmptyWardrobe } from '@/features/wardrobe/empty-wardrobe.tsx'
import { ItemDrawing, ItemPhoto, SmallItemDrawing } from '@/features/wardrobe/item-picture.tsx'
import { PlaceSheet } from '@/features/wardrobe/place-sheet.tsx'
import { WardrobeSwitch } from '@/features/wardrobe/wardrobe-switch.tsx'
import { DaySwitch } from '@/features/weather/day-switch.tsx'
import { WeatherDetails, WeatherTitle } from '@/features/weather/weather.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'
import { dayOn, daysBetween, namePastDay } from '@/lib/days.ts'
import { useNow } from '@/lib/use-now.ts'

import { useDay } from './-use-day.ts'
import { useSpin } from './-use-spin.ts'

export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(lastBackupQuery),
  head: () => ({ meta: [{ title: pageTitle(copy.today.title) }] }),
  component: TodayScreen,
})

function TodayScreen() {
  const { wardrobes, chosen, allItems, day, request } = useDay()
  const { mutate: chooseWardrobe } = useMutation(chooseWardrobeMutation)
  const { mutate: savePlan } = useMutation(savePlanMutation)
  const { plan, conditions, outlook, switched } = day
  const hasClothes = conditions.items.length > 0

  return (
    <Screen
      title={outlook ? <WeatherTitle outlook={outlook} /> : copy.today.title}
      lead={
        switched && <DaySwitch isTonight={plan.isForTonight} onSwitch={() => savePlan(switched)} />
      }
      action={<SettingsLink />}
    >
      {chosen.place ? (
        <WeatherDetails
          outlook={outlook}
          day={switched ? undefined : copy.weather.days[outlook?.isTomorrow ? 'tomorrow' : 'today']}
          place={chosen.place.name ?? chosen.name}
          request={request}
        />
      ) : (
        <ChoosePlace wardrobe={chosen} />
      )}
      <BackupReminder itemCount={allItems.length} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6">
        {hasClothes && (
          <OccasionChoice
            chosen={plan.occasion}
            onChoose={(occasion) => savePlan(withOccasion(plan, occasion))}
          />
        )}
        {wardrobes.length > 1 && (
          <WardrobeSwitch
            wardrobes={wardrobes}
            chosen={chosen}
            items={allItems}
            onChoose={chooseWardrobe}
          />
        )}
      </div>
      {hasClothes ? <Outfit day={day} onChange={savePlan} /> : <EmptyWardrobe />}
    </Screen>
  )
}

/** Leads to Settings, where a backup is made. It goes away only with a backup. */
function BackupReminder({ itemCount }: { itemCount: number }) {
  const { data: lastBackup } = useSuspenseQuery(lastBackupQuery)
  const today = dayOn(useNow())
  const daysSince = lastBackup ? daysBetween(dayOn(Date.parse(lastBackup)), today) : undefined
  if (!needsBackup({ itemCount, daysSince })) return null

  return (
    <Link
      to="/settings"
      className="mt-3 flex min-h-12 press items-center justify-between gap-3 rounded-2xl bg-card px-4 py-2"
    >
      <span className="text-pretty">{copy.backup.remind(daysSince)}</span>
      <span className="shrink-0 font-semibold">{copy.backup.create}</span>
    </Link>
  )
}

const drawItem: RenderDrawing = (item, className) => (
  <ItemDrawing item={item} className={className} />
)

const drawSmallItem: RenderDrawing = (item, className) => (
  <SmallItemDrawing item={item} className={className} />
)

const showPhoto = ({ photoId }: Item, className: string) =>
  photoId && <ItemPhoto photoId={photoId} className={className} />

/** Most notes have one or two lines, and the figure below stays where it is, dressed or not. */
const NOTE = 'mt-2 block min-h-12 text-pretty wrap-anywhere'

type OutfitProps = { day: Day; onChange: (plan: Plan) => void }

function Outfit({ day: { plan, conditions, outlook }, onChange }: OutfitProps) {
  const [isChoosing, setIsChoosing] = useState(false)
  const look = lookFor(plan, conditions)
  const { spin } = useSpin(look)
  if (!look) return <BeforeSuitUp plan={plan} conditions={conditions} />

  return (
    <>
      <output data-rolling={spin && ''} className={`reveal ${NOTE}`}>
        {noteOn(look, outlook !== undefined)}
      </output>
      <SuggestedOutfit
        plan={plan}
        look={look}
        isForTomorrow={outlook?.isTomorrow === true}
        onAdjust={() => setIsChoosing(true)}
        onChange={onChange}
      />
      <ChoicesSheet
        plan={plan}
        look={look}
        isOpen={isChoosing}
        onOpenChange={setIsChoosing}
        drawing={drawItem}
        onChange={onChange}
      />
    </>
  )
}

type SuggestedOutfitProps = {
  plan: Plan
  look: Look
  isForTomorrow: boolean
  onAdjust: () => void
  onChange: (plan: Plan) => void
}

function SuggestedOutfit(props: SuggestedOutfitProps) {
  const { plan, look, isForTomorrow, onAdjust, onChange } = props
  const [opened, setOpened] = useState<Item>()
  const [isOpen, setIsOpen] = useState(false)
  const { spin, stopSpin } = useSpin(look)
  const { data: worn } = useSuspenseQuery(wornQuery)
  const today = dayOn(useNow())
  const shown = opened ?? look.outfit.base
  const lastWorn = lastWornOn(shown.id, worn)
  const { locked, choices } = look.situation
  const adjusted = locked.length + Object.keys(choices).length
  const previous = goBack(plan, look)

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
        lastWorn={lastWorn && namePastDay(lastWorn, today)}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        drawing={drawItem}
        photo={showPhoto}
        link={
          <Link
            to="/wardrobe/$itemId"
            params={{ itemId: shown.id }}
            className={buttonVariants({ variant: 'ghost' })}
          >
            {copy.outfit.openItem}
          </Link>
        }
        onReplace={setOpened}
        onChange={onChange}
      />
      <BottomActions>
        {previous && (
          <Button
            variant="secondary"
            size="icon"
            aria-label={copy.outfit.previous}
            onClick={() => onChange(previous)}
          >
            <PreviousIcon />
          </Button>
        )}
        <Button
          variant="secondary"
          aria-label={copy.choices.open(adjusted)}
          onClick={onAdjust}
          className="relative px-4"
        >
          <AdjustIcon />
          {copy.choices.adjust}
          {adjusted > 0 && (
            <span className="absolute -top-1 right-0 grid size-5 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {adjusted}
            </span>
          )}
        </Button>
        {isForTomorrow ? (
          <p className="flex-1 self-center text-sm text-pretty text-muted-foreground">
            {copy.outfit.wearTomorrow}
          </p>
        ) : (
          <WearButton look={look} today={today} worn={worn} />
        )}
      </BottomActions>
    </>
  )
}

type WearButtonProps = { look: Look; today: string; worn: readonly WornOutfit[] }

/** Saves the outfit in the history, and takes it out again. */
function WearButton({ look, today, worn }: WearButtonProps) {
  const saving = useMutation(saveWornMutation)
  const removing = useMutation(deleteWornMutation)
  const isWorn = isWornOn(today, look, worn)

  return (
    <Button
      variant="secondary"
      aria-label={isWorn ? copy.outfit.undoWear : undefined}
      disabled={saving.isPending || removing.isPending}
      onClick={() => (isWorn ? removing : saving).mutate(wornOutfitOf(look, today))}
      className="ml-auto pr-5 pl-3"
    >
      <CheckMark isOn={isWorn} />
      {isWorn ? copy.outfit.worn : copy.outfit.wear}
    </Button>
  )
}

/** The figure waits where the outfit will be, above the room for its actions, so nothing jumps when the clothes come. */
function BeforeSuitUp({ plan, conditions }: Pick<Day, 'plan' | 'conditions'>) {
  const occasion = copy.occasionsInText[plan.occasion]
  const situation = situationFor(plan, conditions)
  const missing = missingSlots(situation)
  const isReady = missing.length === 0

  return (
    <>
      <p className={`${NOTE} text-muted-foreground`}>
        {isReady
          ? copy.today.beforeSuitUp(occasion)
          : copy.today.missing(
              missing.map((slot) => copy.outfit.parts[slot]),
              occasion,
            )}
      </p>
      {!isReady && (
        <Link to="/add" className={buttonVariants({ className: 'mt-2 self-start' })}>
          {copy.wardrobe.empty.action}
        </Link>
      )}
      <div className="mb-20 flex grow flex-col">
        <FigureRoom>
          {(height) => (
            <>
              <PassingClothes situation={situation} figureHeight={height} drawing={drawSmallItem} />
              <BareFigure height={height} hasBowTie={isReady} />
            </>
          )}
        </FigureRoom>
      </div>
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
        className="mt-3 self-start"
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
