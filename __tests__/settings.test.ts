import { expect, test } from 'vitest'
import { type Automation, buildYaml, generateSteps } from '~/lib/automation'
import { parseSettings } from '~/lib/settings'
import { newKeyframeId, PRESETS } from '~/presets'

const withoutIds = (a: Automation) => ({ ...a, keyframes: a.keyframes.map(k => ({ ...k, id: '' })) })

test('every preset survives a round trip through its generated YAML', () => {
	for (const preset of PRESETS) {
		const a = preset.create()
		const imported = parseSettings(buildYaml(a, generateSteps(a)).yaml, newKeyframeId)
		expect(imported && withoutIds(imported)).toEqual(withoutIds(a))
	}
})

test('rejects YAML without valid settings', () => {
	const a = PRESETS[1].create()
	const yaml = buildYaml(a, generateSteps(a)).yaml
	expect(parseSettings('metadata:\n  name: Hand written\n', newKeyframeId)).toBeNull()
	expect(parseSettings(yaml.replace('"steps":30', '"steps":"30"'), newKeyframeId)).toBeNull()
	expect(parseSettings(yaml.replace('"name":"warm white"', '"name":"constructor"'), newKeyframeId)).toBeNull()
	expect(parseSettings(yaml.replace('"keyframes":[', '"keyframes":[null,'), newKeyframeId)).toBeNull()
})
