import type { FC } from 'react'
import {
	type Automation,
	type Curve,
	durationMinutes,
	formatDuration,
	maxSteps,
	rescaleKeyframes,
	STEP_OPTIONS,
	stepCount,
	WEEKDAYS,
	type Weekday,
	weekdaySummary,
	type YamlFormat
} from '~/lib/automation'
import { cn } from '~/lib/cn'
import { Card, CommitInput, inputClass, labelClass, Toggle } from './ui'

const CURVES: { value: Curve; label: string }[] = [
	{ value: 'linear', label: 'Linear (constant rate)' },
	{ value: 'ease-in-out', label: 'Ease in-out (smooth cosine)' },
	{ value: 'exponential', label: 'Exponential (perceptual dimming)' }
]

const FORMATS: { value: YamlFormat; label: string; hint: string }[] = [
	{
		value: 'schedule',
		label: 'One automation per step',
		hint: 'Each step gets its own time.schedule starter. The condition is checked at every step.'
	},
	{
		value: 'sequence',
		label: 'Single run with delays',
		hint: 'One starter, then time.delay between steps. The condition is only checked at the start.'
	}
]

const pill = (active: boolean) =>
	cn(
		'rounded-xl border py-2 font-mono font-semibold text-xs transition',
		active
			? 'border-amber-400 bg-amber-500 text-slate-950 shadow-amber-500/20 shadow-md'
			: 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
	)

const DAY_PRESETS: { label: string; days: Weekday[] }[] = [
	{ label: 'Every day', days: [...WEEKDAYS] },
	{ label: 'Mon–Fri', days: ['MON', 'TUE', 'WED', 'THU', 'FRI'] },
	{ label: 'Sat–Sun', days: ['SAT', 'SUN'] }
]

interface SettingsCardProps {
	automation: Automation
	update: (patch: Partial<Automation>) => void
	showToast: (message: string) => void
}

export const SettingsCard: FC<SettingsCardProps> = ({ automation: a, update, showToast }) => {
	const setRange = (startTime: string, endTime: string) =>
		update({
			startTime,
			endTime,
			keyframes: rescaleKeyframes(
				a.keyframes,
				{ start: a.startTime, end: a.endTime },
				{ start: startTime, end: endTime }
			)
		})

	const toggleDay = (day: Weekday, on: boolean) => {
		if (!on && a.weekdays.length <= 1) return showToast('At least one weekday must stay selected.')
		const next = on ? [...a.weekdays, day] : a.weekdays.filter(d => d !== day)
		update({ weekdays: WEEKDAYS.filter(d => next.includes(d)) })
	}

	const max = maxSteps(a)
	const count = stepCount(a)
	const isCustom = !STEP_OPTIONS.includes(count)
	// max is in seconds; show the step length in seconds below one minute.
	const [perStep, perStepUnit] = max / count < 60 ? [max / count, 'sec'] : [max / count / 60, 'min']
	const rangeLimit = `A ${max / 60}-minute range fits at most ${max} steps (one per second).`

	const format = FORMATS.find(f => f.value === a.format) ?? FORMATS[0]

	return (
		<Card
			title="Schedule & device"
			icon={<path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />}
			actions={
				<span className="rounded-lg border border-slate-700/60 bg-slate-800/90 px-2.5 py-1 font-mono text-amber-300 text-xs">
					{formatDuration(durationMinutes(a.startTime, a.endTime))}
				</span>
			}
		>
			<div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div>
					<label htmlFor="script-name" className={labelClass}>
						Automation name
					</label>
					<input
						id="script-name"
						className={inputClass}
						value={a.name}
						onChange={e => update({ name: e.target.value })}
					/>
				</div>
				<div>
					<label htmlFor="device-name" className={labelClass}>
						Device name
					</label>
					<input
						id="device-name"
						className={inputClass}
						value={a.device}
						onChange={e => update({ device: e.target.value })}
					/>
				</div>
			</div>

			<div className="mb-5">
				<label htmlFor="script-desc" className={labelClass}>
					Description
				</label>
				<input
					id="script-desc"
					className={inputClass}
					value={a.description}
					onChange={e => update({ description: e.target.value })}
				/>
			</div>

			<div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-12">
				<div className="sm:col-span-3">
					<label htmlFor="start-time" className={labelClass}>
						Start time
					</label>
					<CommitInput
						id="start-time"
						type="time"
						className="px-3 font-mono"
						value={a.startTime}
						onCommit={v => setRange(v, a.endTime)}
					/>
				</div>
				<div className="sm:col-span-3">
					<label htmlFor="end-time" className={labelClass}>
						End time
					</label>
					<CommitInput
						id="end-time"
						type="time"
						className="px-3 font-mono"
						value={a.endTime}
						onCommit={v => setRange(a.startTime, v)}
					/>
				</div>
				<div role="group" aria-labelledby="steps-label" className="sm:col-span-6">
					<div className="mb-1.5 flex items-center justify-between gap-2">
						<span id="steps-label" className="font-medium text-slate-400 text-xs">
							Steps
						</span>
						<span className="font-mono text-[11px] text-slate-500">
							{Number.isInteger(perStep) ? '' : '≈ '}
							{Number(perStep.toFixed(1))} {perStepUnit} each
						</span>
					</div>
					<div className="grid grid-cols-6 gap-1.5">
						{STEP_OPTIONS.map(n => (
							<button
								key={n}
								type="button"
								disabled={n > max}
								title={n > max ? rangeLimit : undefined}
								aria-pressed={count === n}
								onClick={() => update({ steps: n })}
								className={cn(pill(count === n), 'disabled:cursor-not-allowed disabled:opacity-40')}
							>
								{n}
							</button>
						))}
						<CommitInput
							type="number"
							min={1}
							max={max}
							placeholder="Custom"
							aria-label="Custom number of steps"
							value={isCustom ? String(count) : ''}
							onCommit={v => {
								const n = Math.round(Number(v))
								if (!(n >= 1)) return
								if (n > max) showToast(rangeLimit)
								update({ steps: Math.min(n, max) })
							}}
							className={cn(
								pill(isCustom),
								'px-1 text-center [appearance:textfield] placeholder:text-slate-500 [&::-webkit-inner-spin-button]:appearance-none'
							)}
						/>
					</div>
				</div>
			</div>

			<div role="group" aria-labelledby="weekday-label" className="mb-5 border-slate-800/80 border-t pt-4">
				<div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
					<span id="weekday-label" className="font-medium text-slate-400 text-xs">
						Weekday filter
					</span>
					<div className="flex items-center gap-1.5">
						{DAY_PRESETS.map(p => (
							<button
								key={p.label}
								type="button"
								onClick={() => update({ weekdays: p.days })}
								className="rounded-lg border border-slate-700/60 bg-slate-800 px-2.5 py-1 font-medium text-[11px] text-slate-200 transition hover:bg-slate-700"
							>
								{p.label}
							</button>
						))}
					</div>
				</div>
				<div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
					{WEEKDAYS.map(day => {
						const on = a.weekdays.includes(day)
						return (
							<label
								key={day}
								className={cn(
									'flex cursor-pointer select-none items-center justify-center gap-1.5 rounded-xl border px-1.5 py-2 font-mono font-semibold text-xs transition',
									on
										? 'border-amber-400/80 bg-amber-500/20 text-amber-200'
										: 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500'
								)}
							>
								<input
									type="checkbox"
									checked={on}
									onChange={e => toggleDay(day, e.target.checked)}
									className="h-3.5 w-3.5 cursor-pointer rounded accent-amber-500"
								/>
								{day}
							</label>
						)
					})}
				</div>
				<p className="mt-2 text-[11px] text-slate-500">
					{a.weekdays.length === 7
						? 'All 7 days selected. The weekdays list is left out of the YAML.'
						: `Active on ${weekdaySummary(a.weekdays)}. The weekdays list goes under every time.schedule starter.`}
				</p>
			</div>

			<div className="grid grid-cols-1 gap-4 border-slate-800/80 border-t pt-4 sm:grid-cols-2">
				<div className="space-y-3">
					<Toggle
						id="toggle-only-on"
						checked={a.onlyWhenOn}
						onChange={onlyWhenOn => update({ onlyWhenOn })}
						title="Only run when the light is on"
						hint={
							<>
								Adds a <code className="text-slate-400">device.state.OnOff</code> condition
							</>
						}
					/>
					<Toggle
						id="toggle-omit-redundant"
						checked={a.omitRedundant}
						onChange={omitRedundant => update({ omitRedundant })}
						title="Skip unchanged steps (compact YAML)"
						hint="Leaves out commands whose color or brightness did not change"
					/>
				</div>
				<div className="space-y-3">
					<div>
						<label htmlFor="dimming-curve" className={labelClass}>
							Dimming curve
						</label>
						<select
							id="dimming-curve"
							className={cn(inputClass, 'text-xs')}
							value={a.curve}
							onChange={e => {
								const curve = CURVES.find(c => c.value === e.target.value)
								if (curve) update({ curve: curve.value })
							}}
						>
							{CURVES.map(c => (
								<option key={c.value} value={c.value}>
									{c.label}
								</option>
							))}
						</select>
					</div>
					<div>
						<label htmlFor="yaml-format" className={labelClass}>
							YAML format
						</label>
						<select
							id="yaml-format"
							className={cn(inputClass, 'text-xs')}
							value={a.format}
							onChange={e => {
								const next = FORMATS.find(f => f.value === e.target.value)
								if (next) update({ format: next.value })
							}}
						>
							{FORMATS.map(f => (
								<option key={f.value} value={f.value}>
									{f.label}
								</option>
							))}
						</select>
						<p className="mt-2 text-[11px] text-slate-500">{format.hint}</p>
					</div>
				</div>
			</div>
		</Card>
	)
}
