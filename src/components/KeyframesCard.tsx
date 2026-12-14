import type { FC } from 'react'
import {
	type Automation,
	clampKeyframeTime,
	colorFromStep,
	colorLabel,
	midpointKeyframe,
	placeKeyframes,
	type Step,
	stepAtTime
} from '~/lib/automation'
import { cn } from '~/lib/cn'
import { type ColorMode, isNamedColor, type Keyframe, keyframeHex, NAMED_COLOR_LIST, NAMED_COLORS } from '~/lib/color'
import { newKeyframeId } from '~/presets'
import { Card, CommitInput, primaryButton } from './ui'

const MODES: { value: ColorMode; label: string }[] = [
	{ value: 'kelvin', label: 'Kelvin (K)' },
	{ value: 'hex', label: 'Hex RGB' },
	{ value: 'named', label: 'Named color' }
]

const smallInput =
	'rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-white text-xs focus:border-amber-400 focus:outline-none'
const rowHeader = 'mb-1 flex justify-between text-[11px] text-slate-400'

const disabledRange = 'w-full disabled:cursor-not-allowed disabled:opacity-40'

const COLOR_LABELS: Record<ColorMode, string> = {
	kelvin: 'Temperature',
	hex: 'Hex color',
	named: 'Named color'
}

interface ChannelHeaderProps {
	label: string
	value: string
	auto: boolean
	/** Left out on start and end keyframes, which always pin both values. */
	onAutoChange?: (auto: boolean) => void
	valueClass?: string
}

const ChannelHeader: FC<ChannelHeaderProps> = ({ label, value, auto, onAutoChange, valueClass = 'text-slate-200' }) => (
	<div className={rowHeader}>
		{onAutoChange ? (
			<label
				title="Uncheck to interpolate this value from the keyframes around it"
				className="flex cursor-pointer select-none items-center gap-1.5"
			>
				<input
					type="checkbox"
					aria-label={`Set ${label.toLowerCase()} at this keyframe`}
					checked={!auto}
					onChange={e => onAutoChange(!e.target.checked)}
					className="h-3 w-3 cursor-pointer accent-amber-500"
				/>
				{label}
			</label>
		) : (
			<span>{label}</span>
		)}
		<span className={cn('font-mono', auto ? 'text-slate-500' : valueClass)}>
			{auto ? `auto · ${value}` : value}
		</span>
	</div>
)

interface KeyframeRowProps {
	keyframe: Keyframe
	anchor: 'START' | 'END' | null
	/** What the automation has at this keyframe, shown for values on auto. */
	interpolated: Step
	onAuto: (channel: 'color' | 'brightness', auto: boolean) => void
	onChange: (patch: Partial<Keyframe>) => void
	onTimeCommit: (time: string) => void
	onDelete: () => void
}

const KeyframeRow: FC<KeyframeRowProps> = ({
	keyframe: k,
	anchor,
	interpolated,
	onAuto,
	onChange,
	onTimeCommit,
	onDelete
}) => {
	const swatch = k.autoColor ? interpolated.previewHex : keyframeHex(k)
	const brightness = k.autoBrightness ? interpolated.brightness : k.brightness
	const pinnedColor = k.mode === 'kelvin' ? `${k.kelvin}K` : k.mode === 'hex' ? k.hex : k.name
	return (
		<div className="rounded-xl border border-slate-800 bg-slate-900/85 p-3.5 transition hover:border-slate-700">
			<div className="mb-3 flex flex-wrap items-center justify-between gap-2">
				<div className="flex items-center gap-2.5">
					<span
						className="h-5 w-5 shrink-0 rounded-full border border-white/25"
						style={{ backgroundColor: swatch, boxShadow: `0 0 10px ${swatch}66` }}
					/>
					{anchor ? (
						<div
							title={anchor === 'START' ? 'Set by Start time above' : 'Set by End time above'}
							className="inline-flex cursor-default select-none items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/90 px-2.5 py-1 font-mono text-slate-200 text-xs"
						>
							<svg
								className="h-3.5 w-3.5 shrink-0 text-slate-400"
								fill="none"
								viewBox="0 0 24 24"
								stroke="currentColor"
								strokeWidth={2}
								aria-hidden="true"
							>
								<path
									strokeLinecap="round"
									strokeLinejoin="round"
									d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
								/>
							</svg>
							<span>{k.time}</span>
							<span className="ml-0.5 rounded border border-amber-500/25 bg-amber-500/15 px-1.5 py-0.5 font-sans font-semibold text-[10px] text-amber-300 uppercase tracking-wider">
								{anchor}
							</span>
						</div>
					) : (
						<CommitInput
							type="time"
							aria-label="Keyframe time"
							value={k.time}
							onCommit={onTimeCommit}
							className="w-auto rounded-lg border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs"
						/>
					)}
				</div>
				<div className="flex items-center gap-2">
					<select
						aria-label="Color mode"
						disabled={k.autoColor}
						className={cn(smallInput, 'disabled:opacity-40')}
						value={k.mode}
						onChange={e => {
							const mode = MODES.find(m => m.value === e.target.value)
							if (mode) onChange({ mode: mode.value })
						}}
					>
						{MODES.map(m => (
							<option key={m.value} value={m.value}>
								{m.label}
							</option>
						))}
					</select>
					{!anchor && (
						<button
							type="button"
							title="Delete keyframe"
							aria-label="Delete keyframe"
							onClick={onDelete}
							className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400"
						>
							<svg
								className="h-4 w-4"
								fill="none"
								viewBox="0 0 24 24"
								stroke="currentColor"
								strokeWidth={2}
								aria-hidden="true"
							>
								<path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
							</svg>
						</button>
					)}
				</div>
			</div>

			<div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
				<div>
					<ChannelHeader
						label={COLOR_LABELS[k.autoColor ? interpolated.color.type : k.mode]}
						value={k.autoColor ? colorLabel(interpolated.color) : pinnedColor}
						auto={k.autoColor}
						onAutoChange={!anchor || k.autoColor ? auto => onAuto('color', auto) : undefined}
					/>
					{k.autoColor &&
						(interpolated.color.type === 'kelvin' ? (
							<input
								type="range"
								aria-label="Temperature"
								disabled
								readOnly
								min={1800}
								max={6500}
								value={interpolated.color.value}
								className={disabledRange}
							/>
						) : (
							<div className={cn(smallInput, 'flex items-center gap-2 text-slate-400')}>
								<span
									className="h-3 w-3 rounded-full"
									style={{ backgroundColor: interpolated.previewHex }}
								/>
								{colorLabel(interpolated.color)}
							</div>
						))}
					{!k.autoColor && k.mode === 'kelvin' && (
						<input
							type="range"
							aria-label="Temperature"
							min={1800}
							max={6500}
							step={50}
							value={k.kelvin}
							onChange={e => onChange({ kelvin: Number(e.target.value) })}
							className="w-full"
						/>
					)}
					{!k.autoColor && k.mode === 'hex' && (
						<div className="flex items-center gap-2">
							<input
								type="color"
								aria-label="Pick color"
								value={k.hex}
								onChange={e => onChange({ hex: e.target.value.toUpperCase() })}
								className="h-7 w-9 shrink-0 cursor-pointer"
							/>
							<CommitInput
								type="text"
								aria-label="Hex value"
								value={k.hex}
								onCommit={v => {
									const hex = (v.startsWith('#') ? v : `#${v}`).toUpperCase()
									if (/^#[0-9A-F]{6}$/.test(hex)) onChange({ hex })
								}}
								className="rounded-lg border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-xs"
							/>
						</div>
					)}
					{!k.autoColor && k.mode === 'named' && (
						<select
							aria-label="Named color"
							className={cn(smallInput, 'w-full py-1.5')}
							value={k.name}
							onChange={e => {
								if (isNamedColor(e.target.value)) onChange({ name: e.target.value })
							}}
						>
							{NAMED_COLOR_LIST.map(name => (
								<option key={name} value={name}>
									{name} ({NAMED_COLORS[name]})
								</option>
							))}
						</select>
					)}
				</div>
				<div>
					<ChannelHeader
						label="Brightness"
						value={`${brightness}%`}
						auto={k.autoBrightness}
						onAutoChange={!anchor || k.autoBrightness ? auto => onAuto('brightness', auto) : undefined}
						valueClass="text-amber-300"
					/>
					<input
						type="range"
						aria-label="Brightness"
						min={1}
						max={100}
						disabled={k.autoBrightness}
						value={brightness}
						onChange={e => onChange({ brightness: Number(e.target.value) })}
						className={disabledRange}
					/>
				</div>
			</div>
		</div>
	)
}

interface KeyframesCardProps {
	automation: Automation
	setKeyframes: (keyframes: Keyframe[]) => void
	showToast: (message: string) => void
}

export const KeyframesCard: FC<KeyframesCardProps> = ({ automation: a, setKeyframes, showToast }) => {
	const sorted = placeKeyframes(a.keyframes, a.startTime)
	const patch = (id: string, p: Partial<Keyframe>) =>
		setKeyframes(a.keyframes.map(k => (k.id === id ? { ...k, ...p } : k)))

	return (
		<Card
			title="Color & brightness keyframes"
			subtitle="Start and end are locked to the schedule. Keyframes in between scale when the range changes."
			icon={
				<path
					strokeLinecap="round"
					strokeLinejoin="round"
					d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
				/>
			}
			actions={
				<button
					type="button"
					className={cn(primaryButton, 'shrink-0')}
					onClick={() => setKeyframes([...a.keyframes, midpointKeyframe(a, newKeyframeId())])}
				>
					+ Add keyframe
				</button>
			}
		>
			<div className="space-y-3">
				{sorted.map((k, i) => (
					<KeyframeRow
						key={k.id}
						keyframe={k}
						anchor={i === 0 ? 'START' : i === sorted.length - 1 ? 'END' : null}
						interpolated={stepAtTime(a, k.time)}
						onAuto={(channel, auto) => {
							// Turning a value back on starts it where the interpolation had it, so nothing jumps.
							const step = stepAtTime(a, k.time)
							if (channel === 'brightness')
								patch(
									k.id,
									auto
										? { autoBrightness: true }
										: { autoBrightness: false, brightness: step.brightness }
								)
							else patch(k.id, auto ? { autoColor: true } : { autoColor: false, ...colorFromStep(step) })
						}}
						onChange={p => patch(k.id, p)}
						onTimeCommit={value => {
							const { time, clamped } = clampKeyframeTime(a, value)
							if (clamped) showToast('Keyframes in between stay inside the start and end time.')
							patch(k.id, { time })
						}}
						onDelete={() => setKeyframes(a.keyframes.filter(f => f.id !== k.id))}
					/>
				))}
			</div>
		</Card>
	)
}
