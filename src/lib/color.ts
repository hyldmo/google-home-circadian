export const NAMED_COLORS = {
	orange: '#FF6B00',
	red: '#FF0000',
	'warm white': '#FFD9B3',
	candlelight: '#FFA84C',
	amber: '#FF8C00',
	coral: '#FF7F50',
	gold: '#FFD700',
	'deep sky blue': '#00BFFF',
	blue: '#0055FF',
	purple: '#8B5CF6'
}
export type NamedColor = keyof typeof NAMED_COLORS
// hasOwn, not `in`: imported names like "constructor" must not pass.
export const isNamedColor = (v: string): v is NamedColor => Object.hasOwn(NAMED_COLORS, v)
export const NAMED_COLOR_LIST = Object.keys(NAMED_COLORS).filter(isNamedColor)

export type ColorMode = 'kelvin' | 'hex' | 'named'

export interface Keyframe {
	id: string
	time: string
	mode: ColorMode
	kelvin: number
	hex: string
	name: NamedColor
	brightness: number
	/** Not pinned here: interpolated from the keyframes around it. */
	autoColor: boolean
	autoBrightness: boolean
}

export interface Rgb {
	r: number
	g: number
	b: number
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

const channel = (n: number) => Math.round(Math.max(0, Math.min(255, n)))

/** Tanner Helland's approximation of black-body color. */
export function kelvinToRgb(kelvin: number): Rgb {
	const temp = Math.max(1000, Math.min(40000, kelvin || 2700)) / 100
	if (temp <= 66) {
		return {
			r: 255,
			g: channel(99.4708025861 * Math.log(temp) - 161.1195681661),
			b: channel(temp <= 19 ? 0 : 138.5177312231 * Math.log(temp - 10) - 305.0447927307)
		}
	}
	return {
		r: channel(329.698727446 * (temp - 60) ** -0.1332047592),
		g: channel(288.1221695283 * (temp - 60) ** -0.0755148492),
		b: 255
	}
}

export function hexToRgb(hex: string): Rgb {
	const clean = hex.replace('#', '').trim()
	const full =
		clean.length === 3
			? clean
					.split('')
					.map(c => c + c)
					.join('')
			: clean.padEnd(6, '0').slice(0, 6)
	const n = Number.parseInt(full, 16) || 0
	return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

export const rgbToHex = ({ r, g, b }: Rgb) =>
	`#${[r, g, b].map(n => channel(n).toString(16).padStart(2, '0').toUpperCase()).join('')}`

export function keyframeRgb(k: Keyframe): Rgb {
	if (k.mode === 'kelvin') return kelvinToRgb(k.kelvin)
	if (k.mode === 'named') return hexToRgb(NAMED_COLORS[k.name])
	return hexToRgb(k.hex)
}

export const keyframeHex = (k: Keyframe) => rgbToHex(keyframeRgb(k))
