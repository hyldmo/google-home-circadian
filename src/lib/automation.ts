import { type Keyframe, keyframeRgb, lerp, type NamedColor, rgbToHex } from './color'

export const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const
export type Weekday = (typeof WEEKDAYS)[number]
export const STEP_OPTIONS = [10, 30, 60, 120, 360]

export const CURVES = ['linear', 'ease-in-out', 'exponential'] as const
export type Curve = (typeof CURVES)[number]
/** `schedule`: one automation per step, each with its own time.schedule starter. `sequence`: one starter, then time.delay between steps. */
export const YAML_FORMATS = ['schedule', 'sequence'] as const
export type YamlFormat = (typeof YAML_FORMATS)[number]

/** Comment that carries the full settings as JSON, so a script can be imported again. */
export const SETTINGS_MARKER = '# google-home-circadian: '

export interface Automation {
	name: string
	description: string
	device: string
	startTime: string
	endTime: string
	/** Changes after the start, spread evenly over the range. */
	steps: number
	curve: Curve
	weekdays: Weekday[]
	onlyWhenOn: boolean
	omitRedundant: boolean
	format: YamlFormat
	keyframes: Keyframe[]
}

export type StepColor =
	| { type: 'kelvin'; value: number }
	| { type: 'hex'; value: string }
	| { type: 'named'; value: NamedColor }

export interface Step {
	time: string
	/** Seconds after the start. */
	seconds: number
	brightness: number
	previewHex: string
	color: StepColor
}

type PlacedKeyframe = Keyframe & { offset: number }

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

export function toMinutes(time: string): number {
	const [h = 0, m = 0] = time.split(':').map(n => Number.parseInt(n, 10) || 0)
	return (((h * 60 + m) % 1440) + 1440) % 1440
}

export function formatTime(minutes: number): string {
	const wrapped = ((Math.round(minutes) % 1440) + 1440) % 1440
	return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`
}

/** Minutes from start to end. Wraps past midnight; equal times mean a full day. */
export function durationMinutes(start: string, end: string): number {
	const diff = toMinutes(end) - toMinutes(start)
	return diff <= 0 ? diff + 1440 : diff
}

/** Clock time from seconds after midnight. Seconds are only written when not zero. */
export function formatClock(totalSeconds: number): string {
	const s = ((Math.round(totalSeconds) % 86400) + 86400) % 86400
	const sec = s % 60
	return `${formatTime(Math.floor(s / 60))}${sec ? `:${String(sec).padStart(2, '0')}` : ''}`
}

/** Google Home duration, e.g. `30sec`, `1min`, `1min30sec`. */
export function formatSpan(seconds: number): string {
	const m = Math.floor(seconds / 60)
	const s = seconds % 60
	return `${m || !s ? `${m}min` : ''}${s ? `${s}sec` : ''}`
}

export const formatDuration = (minutes: number) => `${Math.floor(minutes / 60)}h ${minutes % 60}m`

function offsetFrom(time: string, startMinutes: number): number {
	const diff = toMinutes(time) - startMinutes
	return diff < 0 ? diff + 1440 : diff
}

export function placeKeyframes(keyframes: Keyframe[], startTime: string): PlacedKeyframe[] {
	const start = toMinutes(startTime)
	return keyframes.map(k => ({ ...k, offset: offsetFrom(k.time, start) })).sort((a, b) => a.offset - b.offset)
}

export function weekdaySummary(days: Weekday[]): string {
	if (days.length === 7) return 'Every day'
	const joined = days.join(',')
	if (joined === 'MON,TUE,WED,THU,FRI') return 'Mon–Fri'
	if (joined === 'SAT,SUN') return 'Sat–Sun'
	return days.join(', ')
}

export function colorLabel(color: StepColor): string {
	if (color.type === 'kelvin') return `${color.value}K`
	if (color.type === 'hex') return `#${color.value}`
	return color.value
}

/** Moves the first and last keyframes onto the new range and scales the ones between proportionally. */
export function rescaleKeyframes(
	keyframes: Keyframe[],
	from: { start: string; end: string },
	to: { start: string; end: string }
): Keyframe[] {
	const oldDuration = Math.max(1, durationMinutes(from.start, from.end))
	const newStart = toMinutes(to.start)
	const newDuration = Math.max(1, durationMinutes(to.start, to.end))
	const placed = placeKeyframes(keyframes, from.start)
	return placed.map(({ offset, ...k }, i) => {
		if (i === 0) return { ...k, time: to.start }
		if (i === placed.length - 1) return { ...k, time: to.end }
		return { ...k, time: formatTime(newStart + Math.round(clamp(offset / oldDuration, 0, 1) * newDuration)) }
	})
}

function frameColor(k: Keyframe): StepColor {
	if (k.mode === 'kelvin') return { type: 'kelvin', value: Math.round(k.kelvin) }
	if (k.mode === 'hex') return { type: 'hex', value: rgbToHex(keyframeRgb(k)).slice(1) }
	return { type: 'named', value: k.name }
}

function curveBrightness(curve: Curve, from: number, to: number, t: number): number {
	if (curve === 'ease-in-out') return lerp(from, to, 0.5 - 0.5 * Math.cos(Math.PI * t))
	if (curve === 'exponential') {
		const b1 = Math.max(1, from)
		return b1 * (Math.max(1, to) / b1) ** t
	}
	return lerp(from, to, t)
}

/** The pinned keyframes on either side of an offset, and how far between them it is. */
function bracket(frames: PlacedKeyframe[], offset: number) {
	const next = frames.findIndex(k => k.offset >= offset)
	const last = frames[frames.length - 1]
	const left = next === -1 ? last : frames[Math.max(0, next - 1)]
	const right = next === -1 ? last : frames[next]
	const span = right.offset - left.offset
	return { left, right, t: span <= 0 ? 0 : clamp((offset - left.offset) / span, 0, 1) }
}

function stepAt(frames: PlacedKeyframe[], seconds: number, startMinutes: number, curve: Curve): Step {
	const offset = seconds / 60
	// A keyframe with a channel on auto doesn't pin it, so that channel blends between the keyframes around it.
	const pinned = (auto: (k: Keyframe) => boolean) => {
		const kept = frames.filter(k => !auto(k))
		return kept.length ? kept : frames
	}
	const b = bracket(
		pinned(k => k.autoBrightness),
		offset
	)
	const { left, right, t } = bracket(
		pinned(k => k.autoColor),
		offset
	)

	const l = keyframeRgb(left)
	const r = keyframeRgb(right)
	const previewHex = rgbToHex({ r: lerp(l.r, r.r, t), g: lerp(l.g, r.g, t), b: lerp(l.b, r.b, t) })

	let color: StepColor
	if (offset === right.offset) color = frameColor(right)
	else if (left.mode === 'kelvin' && right.mode === 'kelvin')
		color = { type: 'kelvin', value: Math.round(lerp(left.kelvin, right.kelvin, t)) }
	// Kelvin↔hex and hex↔hex blend through RGB; named colors can't blend, so hold the previous color.
	else if (left.mode !== 'named' && right.mode !== 'named') color = { type: 'hex', value: previewHex.slice(1) }
	else color = frameColor(left)

	return {
		time: formatClock(startMinutes * 60 + seconds),
		seconds,
		brightness: clamp(Math.round(curveBrightness(curve, b.left.brightness, b.right.brightness, b.t)), 1, 100),
		previewHex,
		color
	}
}

/** Google Home times and delays go down to the second, so a range fits one step per second. */
export const maxSteps = (a: Pick<Automation, 'startTime' | 'endTime'>) => durationMinutes(a.startTime, a.endTime) * 60
export const stepCount = (a: Automation) => clamp(Math.round(a.steps), 1, maxSteps(a))

export function generateSteps(a: Automation): Step[] {
	const frames = placeKeyframes(a.keyframes, a.startTime)
	if (!frames.length) return []
	const total = maxSteps(a)
	const count = stepCount(a)
	// count <= total seconds keeps every rounded step on its own second.
	const offsets = Array.from({ length: count + 1 }, (_, i) => Math.round((i * total) / count))
	const start = toMinutes(a.startTime)
	return offsets.map(seconds => stepAt(frames, seconds, start, a.curve))
}

/** The color and brightness the automation has at a clock time, with the current curve and auto settings. */
export function stepAtTime(a: Automation, time: string): Step {
	const start = toMinutes(a.startTime)
	return stepAt(placeKeyframes(a.keyframes, a.startTime), offsetFrom(time, start) * 60, start, a.curve)
}

/** Keyframe color fields that reproduce a step's color. */
export function colorFromStep(step: Step): Pick<Keyframe, 'mode' | 'kelvin' | 'hex' | 'name'> {
	const { color } = step
	return {
		mode: color.type,
		kelvin: color.type === 'kelvin' ? color.value : 2700,
		hex: color.type === 'hex' ? `#${color.value}` : step.previewHex,
		name: color.type === 'named' ? color.value : 'warm white'
	}
}

/** A keyframe in the widest gap between keyframes, set to the values the automation already has there. */
export function midpointKeyframe(a: Automation, id: string): Keyframe {
	const start = toMinutes(a.startTime)
	const total = durationMinutes(a.startTime, a.endTime)
	const frames = placeKeyframes(a.keyframes, a.startTime)
	let mid = Math.round(total / 2)
	let widest = -1
	for (let i = 0; i < frames.length - 1; i++) {
		const gap = frames[i + 1].offset - frames[i].offset
		if (gap > widest) {
			widest = gap
			mid = frames[i].offset + Math.round(gap / 2)
		}
	}
	const time = formatTime(start + clamp(mid, 1, Math.max(1, total - 1)))
	const step = stepAtTime(a, time)
	return {
		id,
		time,
		...colorFromStep(step),
		brightness: step.brightness,
		autoColor: false,
		autoBrightness: false
	}
}

/** Keeps an intermediate keyframe strictly between start and end. */
export function clampKeyframeTime(a: Automation, time: string): { time: string; clamped: boolean } {
	const start = toMinutes(a.startTime)
	const max = Math.max(1, durationMinutes(a.startTime, a.endTime) - 1)
	const offset = offsetFrom(time, start)
	if (offset >= 1 && offset <= max) return { time, clamped: false }
	return { time: formatTime(start + clamp(offset, 1, max)), clamped: true }
}

// Quote only values that would otherwise break YAML (e.g. "Bedroom: main").
const yamlString = (s: string) => (/^[\s\-?:,[\]{}#&*!|>'"%@`]|: | #|\s$/.test(s) ? JSON.stringify(s) : s)

interface Change {
	step: Step
	color: boolean
	brightness: boolean
}

function changes(steps: Step[], omitRedundant: boolean): Change[] {
	const kept: Change[] = []
	let prevColor = ''
	let prevBrightness = -1
	for (const step of steps) {
		const key = `${step.color.type}:${step.color.value}`
		const first = kept.length === 0
		const color = first || !omitRedundant || key !== prevColor
		const brightness = first || !omitRedundant || step.brightness !== prevBrightness
		if (!(color || brightness)) continue
		prevColor = key
		prevBrightness = step.brightness
		kept.push({ step, color, brightness })
	}
	return kept
}

function colorLine({ type, value }: StepColor): string {
	if (type === 'kelvin') return `temperature: ${value}K`
	if (type === 'hex') return `spectrumRGB: ${value}`
	return `name: ${value}`
}

// Brightness goes first: on a light that is off, it turns the light on at the target level instead of the last one.
function commands(c: Change, device: string, pad: string): string[] {
	const lines: string[] = []
	if (c.brightness)
		lines.push(
			`${pad}- type: device.command.BrightnessAbsolute`,
			`${pad}  devices: ${device}`,
			`${pad}  brightness: ${c.step.brightness}`
		)
	if (c.color)
		lines.push(
			`${pad}- type: device.command.ColorAbsolute`,
			`${pad}  devices: ${device}`,
			`${pad}  color:`,
			`${pad}    ${colorLine(c.step.color)}`
		)
	return lines
}

function starterLines(time: string, weekdays: Weekday[], pad: string): string[] {
	const lines = [`${pad}- type: time.schedule`, `${pad}  at: ${time}`]
	if (weekdays.length) lines.push(`${pad}  weekdays:`, ...weekdays.map(d => `${pad}    - ${d}`))
	return lines
}

const conditionLines = (device: string, pad: string) => [
	`${pad}condition:`,
	`${pad}  type: device.state.OnOff`,
	`${pad}  device: ${device}`,
	`${pad}  state: on`,
	`${pad}  is: true`
]

export function buildYaml(a: Automation, steps: Step[]): { yaml: string; count: number } {
	const device = yamlString(a.device.trim() || 'Ceiling Light - Bedroom')
	// All 7 days is the default, so the list is left out.
	const weekdays = a.weekdays.length < 7 ? a.weekdays : []
	const kept = changes(steps, a.omitRedundant)
	const out = [
		'# Made with https://hyldmo.github.io/google-home-circadian/ - use Import there to edit this script.',
		`${SETTINGS_MARKER}${JSON.stringify({ v: 1, ...a, keyframes: a.keyframes.map(k => ({ ...k, id: undefined })) })}`,
		'',
		'metadata:',
		`  name: ${yamlString(a.name.trim() || 'Smooth light automation')}`,
		`  description: ${yamlString(a.description.trim() || 'Smooth lighting automation')}`,
		'',
		'automations:'
	]

	if (a.format === 'sequence' && kept.length) {
		out.push('  starters:', ...starterLines(kept[0].step.time, weekdays, '    '), '')
		if (a.onlyWhenOn) out.push(...conditionLines(device, '  '), '')
		out.push('  actions:')
		kept.forEach((c, i) => {
			if (i > 0)
				out.push(
					'    - type: time.delay',
					`      for: ${formatSpan(c.step.seconds - kept[i - 1].step.seconds)}`,
					''
				)
			out.push(`    # +${formatSpan(c.step.seconds)}`, ...commands(c, device, '    '), '')
		})
	} else {
		for (const c of kept) {
			out.push('  - starters:', ...starterLines(c.step.time, weekdays, '      '))
			if (a.onlyWhenOn) out.push(...conditionLines(device, '    '))
			out.push('    actions:', ...commands(c, device, '      '), '')
		}
	}

	return { yaml: `${out.join('\n').trimEnd()}\n`, count: kept.length }
}
