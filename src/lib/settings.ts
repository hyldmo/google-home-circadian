import { type Automation, CURVES, SETTINGS_MARKER, WEEKDAYS, YAML_FORMATS } from './automation'
import { isNamedColor, type Keyframe } from './color'

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const MODES = ['kelvin', 'hex', 'named'] as const

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const oneOf = <T>(options: readonly T[], v: unknown): v is T => options.some(o => o === v)
const isTime = (v: unknown): v is string => typeof v === 'string' && TIME.test(v)
const inRange = (v: unknown, min: number, max: number): v is number =>
	typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max

function parseKeyframe(v: unknown, id: string): Keyframe | null {
	if (!isRecord(v)) return null
	// Scripts exported before auto existed have no flags; they mean pinned.
	const { time, mode, kelvin, hex, name, brightness, autoColor = false, autoBrightness = false } = v
	if (!(isTime(time) && oneOf(MODES, mode) && inRange(kelvin, 1000, 40000) && inRange(brightness, 1, 100)))
		return null
	if (typeof hex !== 'string' || !/^#[0-9A-F]{6}$/i.test(hex)) return null
	if (typeof name !== 'string' || !isNamedColor(name)) return null
	if (typeof autoColor !== 'boolean' || typeof autoBrightness !== 'boolean') return null
	return {
		id,
		time,
		mode,
		kelvin: Math.round(kelvin),
		hex: hex.toUpperCase(),
		name,
		brightness: Math.round(brightness),
		autoColor,
		autoBrightness
	}
}

/**
 * Reads the settings comment that buildYaml writes. The text is untrusted (pasted or a file),
 * so every field is checked and anything unexpected rejects the whole import.
 */
export function parseSettings(text: string, newId: () => string): Automation | null {
	const line = text
		.split('\n')
		.map(l => l.trim())
		.find(l => l.startsWith(SETTINGS_MARKER))
	if (!line) return null

	let data: unknown
	try {
		data = JSON.parse(line.slice(SETTINGS_MARKER.length))
	} catch {
		return null
	}
	if (!isRecord(data) || data.v !== 1) return null

	const { name, description, device, startTime, endTime, steps, curve, format, onlyWhenOn, omitRedundant } = data
	if (typeof name !== 'string' || typeof description !== 'string' || typeof device !== 'string') return null
	if (!(isTime(startTime) && isTime(endTime) && oneOf(CURVES, curve) && oneOf(YAML_FORMATS, format))) return null
	if (typeof steps !== 'number' || !Number.isInteger(steps) || steps < 1) return null
	if (typeof onlyWhenOn !== 'boolean' || typeof omitRedundant !== 'boolean') return null

	const days = data.weekdays
	if (!(Array.isArray(days) && days.every(d => oneOf(WEEKDAYS, d)))) return null
	const weekdays = WEEKDAYS.filter(d => days.includes(d))
	if (!weekdays.length) return null

	if (!Array.isArray(data.keyframes) || data.keyframes.length < 2) return null
	const keyframes = data.keyframes.map(k => parseKeyframe(k, newId())).filter(k => k !== null)
	if (keyframes.length !== data.keyframes.length) return null

	// Same key order as the presets, so an imported script exports back to identical YAML.
	return {
		name,
		description,
		device,
		startTime,
		endTime,
		steps,
		curve,
		weekdays,
		onlyWhenOn,
		omitRedundant,
		format,
		keyframes
	}
}
