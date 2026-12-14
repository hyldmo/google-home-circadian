import { describe, expect, test } from 'vitest'
import { buildYaml, generateSteps } from '~/lib/automation'
import { PRESETS } from '~/presets'

const yamlFor = (id: string) => {
	const preset = PRESETS.find(p => p.id === id)
	if (!preset) throw new Error(`No preset ${id}`)
	const automation = preset.create()
	return buildYaml(automation, generateSteps(automation))
}

describe('buildYaml', () => {
	test('wake-up preset is one weekday run that ramps 2200K/1% to 5000K/100% with 1-minute delays', () => {
		const { yaml, count } = yamlFor('wakeup')
		expect(count).toBe(31)
		expect(yaml).toContain(
			'automations:\n  starters:\n    - type: time.schedule\n      at: 06:30\n      weekdays:\n        - MON\n        - TUE\n        - WED\n        - THU\n        - FRI\n'
		)
		expect(yaml).not.toContain('condition:')
		expect(yaml.match(/type: time\.schedule/g)).toHaveLength(1)
		expect(yaml.match(/ {4}- type: time\.delay\n {6}for: 1min/g)).toHaveLength(30)
		expect(yaml).toContain(
			'    # +0 min\n    - type: device.command.BrightnessAbsolute\n      devices: Ceiling Light - Bedroom\n      brightness: 1\n    - type: device.command.ColorAbsolute\n      devices: Ceiling Light - Bedroom\n      color:\n        temperature: 2200K\n'
		)
		expect(yaml.trimEnd()).toMatch(/# \+30 min\n[\s\S]*brightness: 100\n[\s\S]*temperature: 5000K$/)
	})

	test('evening preset is one automation per minute, gated on the light being on', () => {
		const { yaml, count } = yamlFor('evening')
		expect(count).toBe(361)
		expect(yaml.match(/ {2}- starters:/g)).toHaveLength(361)
		expect(yaml.match(/ {4}condition:\n {6}type: device\.state\.OnOff/g)).toHaveLength(361)
		expect(yaml).not.toContain('weekdays:')
		expect(yaml).toContain('        at: 17:00\n')
		expect(yaml.trimEnd()).toMatch(/at: 23:00\n[\s\S]*brightness: 15\n[\s\S]*spectrumRGB: FF0000$/)
	})

	test('steps spread evenly over the range, at most one per minute', () => {
		const wakeup = PRESETS[1].create()
		const delays = (steps: number) => {
			const a = { ...wakeup, steps, omitRedundant: false }
			return buildYaml(a, generateSteps(a)).yaml.match(/for: \d+min/g)
		}
		expect(delays(4)).toEqual(['for: 8min', 'for: 7min', 'for: 8min', 'for: 7min'])
		expect(delays(1000)).toHaveLength(30)
	})
})
