import { type FC, useEffect, useMemo, useState } from 'react'
import { type Automation, buildYaml, generateSteps, weekdaySummary } from '~/lib/automation'
import { cn } from '~/lib/cn'
import { parseSettings } from '~/lib/settings'
import { newKeyframeId, PRESETS, type Preset } from '~/presets'
import { KeyframesCard } from './KeyframesCard'
import { PreviewCard } from './PreviewCard'
import { SettingsCard } from './SettingsCard'
import { YamlCard } from './YamlCard'

const PRESET_ICONS: Record<Preset['id'], string> = {
	evening: 'M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z',
	wakeup: 'M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z'
}

const useToast = () => {
	const [toast, setToast] = useState({ message: '', visible: false })
	useEffect(() => {
		if (!toast.visible) return
		const timer = setTimeout(() => setToast(t => ({ ...t, visible: false })), 2200)
		return () => clearTimeout(timer)
	}, [toast])
	return { toast, showToast: (message: string) => setToast({ message, visible: true }) }
}

const App: FC = () => {
	// null after an import: no preset button is active then.
	const [presetId, setPresetId] = useState<Preset['id'] | null>(PRESETS[0].id)
	// Bumped on every preset load or import so the preview remounts at step 1 with playback stopped.
	const [loads, setLoads] = useState(0)
	const [automation, setAutomation] = useState<Automation>(PRESETS[0].create)
	const { toast, showToast } = useToast()

	const steps = useMemo(() => generateSteps(automation), [automation])
	const { yaml, count } = useMemo(() => buildYaml(automation, steps), [automation, steps])
	const weekdays = weekdaySummary(automation.weekdays)
	const update = (patch: Partial<Automation>) => setAutomation(a => ({ ...a, ...patch }))

	const load = (next: Automation, id: Preset['id'] | null, message: string) => {
		setPresetId(id)
		setAutomation(next)
		setLoads(n => n + 1)
		showToast(message)
	}
	const loadPreset = (preset: Preset) => load(preset.create(), preset.id, `Loaded ${preset.label}`)
	const importYaml = (text: string) => {
		const imported = parseSettings(text, newKeyframeId)
		if (!imported) {
			showToast('No settings found. Only scripts made with this tool can be imported.')
			return false
		}
		load(imported, null, `Imported ${imported.name || 'automation'}`)
		return true
	}

	return (
		<div className="min-h-screen font-sans antialiased selection:bg-amber-500/30 selection:text-amber-200">
			<div className="ambient-backdrop" />

			<div className="relative z-10 mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
				<header className="mb-6 flex flex-col justify-between gap-4 border-slate-800/80 border-b pb-5 sm:flex-row sm:items-center">
					<div className="flex items-center gap-3.5">
						<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 shadow-amber-500/20 shadow-lg">
							<svg
								className="h-6 w-6 text-slate-950"
								fill="none"
								viewBox="0 0 24 24"
								stroke="currentColor"
								strokeWidth={2.2}
								aria-hidden="true"
							>
								<path strokeLinecap="round" strokeLinejoin="round" d={PRESET_ICONS.wakeup} />
							</svg>
						</div>
						<div>
							<h1 className="flex items-center gap-2.5 font-bold text-white text-xl tracking-tight sm:text-2xl">
								Circadian Studio
								<span className="rounded-full border border-amber-500/25 bg-amber-500/15 px-2 py-0.5 font-semibold text-[11px] text-amber-300 uppercase tracking-wider">
									Google Home
								</span>
							</h1>
							<p className="text-slate-400 text-xs sm:text-sm">
								Smooth light automations for the Google Home Script Editor
							</p>
						</div>
					</div>

					<div role="group" aria-label="Presets" className="flex items-center gap-2">
						{PRESETS.map(p => (
							<button
								key={p.id}
								type="button"
								aria-pressed={presetId === p.id}
								onClick={() => loadPreset(p)}
								className={cn(
									'flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-semibold text-xs transition',
									presetId === p.id
										? 'border-amber-400 bg-amber-500 text-slate-950 shadow-amber-500/20 shadow-md'
										: 'border-amber-500/30 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
								)}
							>
								<svg
									className="h-4 w-4"
									fill="none"
									viewBox="0 0 24 24"
									stroke="currentColor"
									strokeWidth={2}
									aria-hidden="true"
								>
									<path strokeLinecap="round" strokeLinejoin="round" d={PRESET_ICONS[p.id]} />
								</svg>
								{p.label}
							</button>
						))}
					</div>
				</header>

				<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
					<div className="space-y-6 lg:col-span-7">
						<SettingsCard automation={automation} update={update} showToast={showToast} />
						<KeyframesCard
							automation={automation}
							setKeyframes={keyframes => update({ keyframes })}
							showToast={showToast}
						/>
					</div>
					<div className="space-y-6 lg:sticky lg:top-6 lg:col-span-5">
						<PreviewCard key={loads} automation={automation} steps={steps} weekdays={weekdays} />
						<YamlCard
							yaml={yaml}
							count={count}
							name={automation.name}
							weekdays={weekdays}
							showToast={showToast}
							onImport={importYaml}
						/>
					</div>
				</div>

				<footer className="mt-8 text-center text-[11px] text-slate-500">
					Open source on{' '}
					<a
						className="underline hover:text-slate-300"
						href="https://github.com/hyldmo/google-home-circadian"
					>
						GitHub
					</a>
					. Paste the YAML into the Script Editor at home.google.com.
				</footer>
			</div>

			<div
				role="status"
				className={cn(
					'pointer-events-none fixed right-5 bottom-5 z-50 rounded-xl bg-emerald-500 px-4 py-2.5 font-semibold text-slate-950 text-xs shadow-xl transition-all duration-200',
					toast.visible ? 'translate-y-0 opacity-100' : 'translate-y-16 opacity-0'
				)}
			>
				{toast.message}
			</div>
		</div>
	)
}

export default App
