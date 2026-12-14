import { type FC, useEffect, useState } from 'react'
import { type Automation, colorLabel, durationMinutes, formatTime, type Step, toMinutes } from '~/lib/automation'
import { hexToRgb } from '~/lib/color'
import { Card } from './ui'

const SPEEDS = [1, 5, 15]

function gradient(steps: Step[]): string {
	const count = Math.min(36, steps.length)
	const stops = Array.from({ length: count }, (_, i) => {
		const pos = i / Math.max(1, count - 1)
		const s = steps[Math.floor(pos * (steps.length - 1))]
		const { r, g, b } = hexToRgb(s.previewHex)
		const dim = 0.25 + (s.brightness / 100) * 0.75
		return `rgb(${Math.round(r * dim)},${Math.round(g * dim)},${Math.round(b * dim)}) ${Math.round(pos * 100)}%`
	})
	return `linear-gradient(90deg, ${stops.join(', ')})`
}

interface PreviewCardProps {
	automation: Automation
	steps: Step[]
	weekdays: string
}

export const PreviewCard: FC<PreviewCardProps> = ({ automation, steps, weekdays }) => {
	// Stored as a fraction so the scrubber keeps its place when the step count changes.
	const [position, setPosition] = useState(0)
	const [playing, setPlaying] = useState(false)
	const [speed, setSpeed] = useState(5)

	const max = Math.max(0, steps.length - 1)
	const index = Math.round(position * max)
	const step = steps[index]

	useEffect(() => {
		if (!playing) return
		const timer = setInterval(() => {
			setPosition(p => (max ? Math.min(max, Math.round(p * max) + speed) / max : 1))
		}, 60)
		return () => clearInterval(timer)
	}, [playing, speed, max])

	useEffect(() => {
		if (playing && index >= max) setPlaying(false)
	}, [playing, index, max])

	useEffect(() => {
		if (!step) return
		const root = document.documentElement.style
		root.setProperty('--ambient-color', step.previewHex)
		root.setProperty('--ambient-opacity', (0.08 + Math.max(0.14, step.brightness / 100) * 0.14).toFixed(2))
	}, [step])

	if (!step) return null

	const alpha = Math.max(0.14, step.brightness / 100)
	const start = toMinutes(automation.startTime)
	const total = durationMinutes(automation.startTime, automation.endTime)

	return (
		<Card
			title="Live preview"
			icon={
				<>
					<path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
					<path
						strokeLinecap="round"
						strokeLinejoin="round"
						d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
					/>
				</>
			}
			actions={
				<div className="flex items-center gap-2">
					<select
						aria-label="Playback speed"
						value={speed}
						onChange={e => setSpeed(Number(e.target.value))}
						className="rounded-xl border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-slate-200 text-xs focus:border-amber-400 focus:outline-none"
					>
						{SPEEDS.map(s => (
							<option key={s} value={s}>
								{s}x
							</option>
						))}
					</select>
					<button
						type="button"
						onClick={() => {
							if (!playing && index >= max) setPosition(0)
							setPlaying(!playing)
						}}
						className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 font-semibold text-amber-300 text-xs transition hover:bg-slate-700"
					>
						<svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
							<path d={playing ? 'M6 19h4V5H6v14zm8-14v14h4V5h-4z' : 'M8 5v14l11-7z'} />
						</svg>
						{playing ? 'Pause' : 'Play'}
					</button>
				</div>
			}
		>
			<div className="relative mb-5 flex min-h-[195px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-950/95 p-6">
				<div
					className="pointer-events-none absolute inset-0 transition-all duration-100"
					style={{
						background: `radial-gradient(circle at 50% 40%, ${step.previewHex} 0%, transparent 72%)`,
						opacity: alpha * 0.6
					}}
				/>
				<div className="relative z-10 flex flex-col items-center text-center">
					<div
						className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-white/25 transition-all duration-100"
						style={{
							backgroundColor: step.previewHex,
							boxShadow: `0 0 ${14 + step.brightness * 0.45}px ${step.previewHex}`,
							opacity: Math.max(0.35, alpha)
						}}
					>
						<svg
							className="h-8 w-8 text-white/95 drop-shadow"
							fill="none"
							viewBox="0 0 24 24"
							stroke="currentColor"
							strokeWidth={1.8}
							aria-hidden="true"
						>
							<path
								strokeLinecap="round"
								strokeLinejoin="round"
								d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
							/>
						</svg>
					</div>
					<div className="font-bold font-mono text-2xl text-white tracking-tight">{step.time}</div>
					<div className="mt-0.5 font-mono text-[11px] text-slate-400">
						{index === 0 ? 'Start' : `Step ${index} of ${steps.length - 1}`}
					</div>
					<div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 font-mono text-xs">
						<span className="rounded-full border border-white/10 bg-slate-900/85 px-2.5 py-0.5 text-slate-100">
							{colorLabel(step.color)}
						</span>
						<span className="rounded-full border border-white/10 bg-slate-900/85 px-2.5 py-0.5 text-amber-300">
							{step.brightness}% brightness
						</span>
						<span className="rounded-full border border-white/10 bg-slate-900/85 px-2.5 py-0.5 text-sky-300">
							{weekdays}
						</span>
					</div>
				</div>
			</div>

			<div className="space-y-2">
				<div
					className="relative h-9 overflow-hidden rounded-xl border border-slate-700/70 shadow-inner"
					style={{ background: gradient(steps) }}
				>
					<input
						type="range"
						aria-label="Timeline"
						min={0}
						max={max}
						value={index}
						onChange={e => {
							setPlaying(false)
							setPosition(max ? Number(e.target.value) / max : 0)
						}}
						className="scrubber absolute inset-0 m-0 h-full w-full opacity-95"
					/>
				</div>
				<div className="flex justify-between px-0.5 font-mono text-[11px] text-slate-400">
					<span>{formatTime(start)}</span>
					<span>{formatTime(start + total / 2)}</span>
					<span>{formatTime(start + total)}</span>
				</div>
			</div>
		</Card>
	)
}
