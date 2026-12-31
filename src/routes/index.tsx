import { useMutation } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'

import shirt from '@/assets/drawings/light-blue-shirt.svg'
import { AdjustIcon, ForwardIcon, PreviousIcon, SettingsIcon } from '@/components/icons.tsx'
import { BottomActions } from '@/components/screen.tsx'
import { Button, buttonVariants } from '@/components/ui/button.tsx'
import { savePlanMutation } from '@/data/plan.ts'
import { chooseWardrobeMutation } from '@/data/wardrobes.ts'
import type { Day } from '@/domain/day.ts'
import type { Item } from '@/domain/item.ts'
import { goBack, situationFor, withOccasion, type Look, type Plan } from '@/domain/plan.ts'
import type { PreferenceChange } from '@/domain/preferences.ts'
import { missingSlots } from '@/domain/suggest.ts'
import type { Wardrobe } from '@/domain/wardrobe.ts'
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
import { OutfitPreferences } from '@/features/preferences/outfit-preferences.tsx'
import { ChoosePlace } from '@/features/wardrobe/choose-place.tsx'
import { ItemDrawing, ItemPhoto, SmallItemDrawing } from '@/features/wardrobe/item-picture.tsx'
import { WardrobeOptions } from '@/features/wardrobe/wardrobe-options.tsx'
import { nameOf } from '@/features/weather/moments.tsx'
import { WeatherArt } from '@/features/weather/weather-art.tsx'
import { headline } from '@/features/weather/weather-text.ts'
import { WEATHER_CORNER, WeatherCorner, WeatherToCome } from '@/features/weather/weather.tsx'
import { copy, pageTitle } from '@/lib/copy.ts'

import { MomentPicker } from './-components/moment-picker.tsx'
import { useDay } from './-hooks/use-day.ts'
import { useMakeOutfit } from './-hooks/use-make-outfit.ts'
import { usePreferences } from './-hooks/use-preferences.ts'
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
  const { moment, plan, conditions, outlook, look } = day
  const place = chosen.place?.name ?? chosen.name
  const isEmpty = conditions.items.length === 0

  return (
    <OccasionSwipe
      chosen={plan.occasion}
      onChoose={(occasion) => savePlan(withOccasion(plan, occasion))}
      // Everything fits between the top of the phone and the navigation, so nothing scrolls.
      className="relative -mt-5.5 -mb-6 flex grow flex-col"
    >
      <h1 className="sr-only">{outlook ? headline(outlook) : copy.today.title}</h1>
      {chosen.place && (
        <WeatherCorner
          outlook={outlook}
          caption={wardrobes.length > 1 ? chosen.name : place}
          day={nameOf(moment)}
          place={place}
          request={request}
          isOpen={isCardOpen}
          onOpenChange={setIsCardOpen}
        >
          {look && <p className="mt-2.5 text-pretty">{noteOn(look, outlook !== undefined)}</p>}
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
      )}
      {!chosen.place && !isEmpty && (
        <ChoosePlace wardrobe={chosen} className={`press ${WEATHER_CORNER}`}>
          <WeatherToCome />
        </ChoosePlace>
      )}
      <SettingsLink />
      {isEmpty ? (
        <FirstSteps wardrobe={chosen} />
      ) : (
        <>
          <MomentPicker />
          <Outfit onChange={savePlan} />
        </>
      )}
    </OccasionSwipe>
  )
}

/** In px. Leaves room for both steps on a low phone. */
const FIRST_FIGURE = 250

const STEP =
  'flex w-full press items-center gap-4 rounded-3xl bg-card py-4 pr-4 pl-5 text-left shadow-control'

/** What a new wardrobe needs before Suit up can dress the figure for the weather. */
function FirstSteps({ wardrobe }: { wardrobe: Wardrobe }) {
  const { title, clothes, place } = copy.today.firstSteps

  return (
    <div className="flex grow flex-col justify-center pb-10">
      <BareFigure height={FIRST_FIGURE} hasBowTie />
      <h2 className="mt-5 mb-4 text-center text-heading">{title}</h2>
      <ul className="-mx-2 flex flex-col gap-2">
        <li>
          <Link to="/add" className={STEP}>
            <Step
              {...clothes}
              art={
                <img src={shirt} alt="" className="size-14 object-contain drop-shadow-garment" />
              }
            />
          </Link>
        </li>
        {!wardrobe.place && (
          <li>
            <ChoosePlace wardrobe={wardrobe} className={STEP}>
              <Step {...place} art={<WeatherArt sky="partly-cloudy" />} />
            </ChoosePlace>
          </li>
        )}
      </ul>
    </div>
  )
}

function Step({ art, title, text }: { art: ReactNode; title: string; text: string }) {
  return (
    <>
      {art}
      <span className="min-w-0 grow">
        <span className="block text-section">{title}</span>
        <span className="block text-sm text-muted-foreground">{text}</span>
      </span>
      <span className="text-muted-foreground">
        <ForwardIcon />
      </span>
    </>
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

/** The row below the figure is the same before and after Suit up, so the figure stays where it is. */
function Outfit({ onChange }: { onChange: (plan: Plan) => void }) {
  const { day, worn } = useDay()
  const { moment, plan, conditions, outlook, look } = day
  const { save, isPending } = usePreferences()
  const { makeNext } = useMakeOutfit()
  const [sheet, setSheet] = useState<'adjust' | 'pair'>()
  const { spin } = useSpin(look)
  const note = look && shortNoteOn(look, outlook !== undefined)
  const previous = look && goBack(plan, look)
  function savePreference(change: PreferenceChange) {
    save(change, () => {
      setSheet(undefined)
      if (!look || !('exclude' in change)) return
      const accessoryChanges = change.exclude.some((id) =>
        look.accessories.some((item) => item.id === id),
      )
      if (!accessoryChanges) makeNext()
    })
  }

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
            {look && <AdjustButton look={look} onPress={() => setSheet('adjust')} />}
            <div className="col-start-2">
              <OccasionChoice
                chosen={plan.occasion}
                onChoose={(occasion) => onChange(withOccasion(plan, occasion))}
              />
            </div>
            {look && !moment.isTomorrow && <WearButton look={look} moment={moment} worn={worn} />}
          </div>
        </div>
      </BottomActions>
      {look && (
        <ChoicesSheet
          pairing={sheet === 'pair'}
          preferences={
            <OutfitPreferences
              key={sheet}
              pairing={sheet === 'pair'}
              onPairing={(pair) => setSheet(pair ? 'pair' : 'adjust')}
              look={look}
              isPending={isPending}
              onChange={savePreference}
            />
          }
          plan={plan}
          look={look}
          isOpen={sheet !== undefined}
          onOpenChange={(open) => setSheet(open ? 'adjust' : undefined)}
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
        // Another time or occasion is another outfit, not a change of this one.
        key={`${plan.day} ${plan.part} ${plan.occasion}`}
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
        <div className="flex flex-col items-center gap-2 text-center">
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
