import { type Automation, WEEKDAYS } from '~/lib/automation'
import { type Keyframe, kelvinToRgb, type NamedColor, rgbToHex } from '~/lib/color'

let nextId = 0
export const newKeyframeId = () => `kf-${++nextId}`

// `auto` leaves brightness to the dimming curve between the keyframes around it.
const kelvin = (time: string, k: number, brightness: number | 'auto'): Keyframe => ({
	id: newKeyframeId(),
	time,
	mode: 'kelvin',
	kelvin: k,
	hex: rgbToHex(kelvinToRgb(k)),
	name: 'warm white',
	brightness: brightness === 'auto' ? 50 : brightness,
	autoColor: false,
	autoBrightness: brightness === 'auto'
})

const hex = (time: string, hexColor: string, k: number, name: NamedColor, brightness: number): Keyframe => ({
	id: newKeyframeId(),
	time,
	mode: 'hex',
	kelvin: k,
	hex: hexColor,
	name,
	brightness,
	autoColor: false,
	autoBrightness: false
})

export interface Preset {
	id: 'evening' | 'wakeup'
	label: string
	create: () => Automation
}

export const PRESETS: Preset[] = [
	{
		id: 'evening',
		label: 'Evening wind-down',
		create: () => ({
			name: 'Smooth Evening Wind-Down',
			description: 'Gradually shifts Ceiling Light from daylight to warm amber to full red only when on',
			device: 'Ceiling Light - Bedroom',
			startTime: '17:00',
			endTime: '23:00',
			steps: 360,
			curve: 'linear',
			weekdays: [...WEEKDAYS],
			onlyWhenOn: true,
			omitRedundant: false,
			format: 'schedule',
			keyframes: [
				kelvin('17:00', 4200, 90),
				kelvin('20:00', 2500, 55),
				hex('22:00', '#FF6A00', 2000, 'orange', 26),
				hex('23:00', '#FF0000', 1800, 'red', 15)
			]
		})
	},
	{
		id: 'wakeup',
		label: 'Sunrise wake-up',
		create: () => ({
			name: 'Sunrise Wake-Up',
			description: '30-minute gradual amber-to-daylight ramp in 1-minute steps on weekdays',
			device: 'Ceiling Light - Bedroom',
			startTime: '06:30',
			endTime: '07:00',
			steps: 30,
			curve: 'exponential',
			weekdays: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
			onlyWhenOn: false,
			omitRedundant: true,
			format: 'sequence',
			keyframes: [
				kelvin('06:30', 2200, 1),
				kelvin('06:35', 2300, 'auto'),
				kelvin('06:40', 2500, 'auto'),
				kelvin('06:45', 3000, 'auto'),
				kelvin('06:50', 3600, 'auto'),
				kelvin('06:55', 4300, 'auto'),
				kelvin('07:00', 5000, 100)
			]
		})
	}
]
