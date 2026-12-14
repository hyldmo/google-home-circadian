import type { FC } from 'react'
import { Card, primaryButton, secondaryButton } from './ui'

interface YamlCardProps {
	yaml: string
	count: number
	name: string
	weekdays: string
	showToast: (message: string) => void
}

export const YamlCard: FC<YamlCardProps> = ({ yaml, count, name, weekdays, showToast }) => {
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(yaml)
			showToast('YAML copied to clipboard')
		} catch {
			showToast('Copy failed. Select the YAML and copy it by hand.')
		}
	}

	const download = () => {
		const slug =
			name
				.toLowerCase()
				.replace(/[^a-z0-9]+/g, '-')
				.replace(/(^-|-$)/g, '') || 'circadian-automation'
		const url = URL.createObjectURL(new Blob([yaml], { type: 'text/yaml;charset=utf-8' }))
		const a = document.createElement('a')
		a.href = url
		a.download = `${slug}.yaml`
		a.click()
		URL.revokeObjectURL(url)
		showToast(`Downloaded ${slug}.yaml`)
	}

	return (
		<Card
			title="Generated YAML"
			icon={<path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />}
			actions={
				<div className="flex items-center gap-2">
					<button type="button" onClick={copy} className={primaryButton}>
						Copy YAML
					</button>
					<button type="button" onClick={download} className={secondaryButton}>
						Download .yaml
					</button>
				</div>
			}
		>
			<div className="mb-3 flex flex-wrap items-center gap-2 font-mono text-[11px]">
				<span className="rounded-md border border-slate-700/60 bg-slate-800/90 px-2 py-0.5 text-sky-300">
					{count} updates
				</span>
				<span className="rounded-md border border-slate-700/60 bg-slate-800/90 px-2 py-0.5 text-slate-300">
					{yaml.split('\n').length.toLocaleString()} lines
				</span>
				<span className="rounded-md border border-slate-700/60 bg-slate-800/90 px-2 py-0.5 text-amber-300">
					{weekdays}
				</span>
			</div>
			<div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
				<pre className="max-h-[430px] overflow-auto whitespace-pre p-4 font-mono text-slate-200 text-xs leading-relaxed">
					<code data-testid="yaml-output">{yaml}</code>
				</pre>
			</div>
		</Card>
	)
}
