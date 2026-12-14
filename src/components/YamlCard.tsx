import { type FC, useState } from 'react'
import { cn } from '~/lib/cn'
import { Card, inputClass, labelClass, primaryButton, secondaryButton } from './ui'

interface YamlCardProps {
	yaml: string
	count: number
	name: string
	weekdays: string
	showToast: (message: string) => void
	/** Returns true when the text held valid settings. */
	onImport: (text: string) => boolean
}

export const YamlCard: FC<YamlCardProps> = ({ yaml, count, name, weekdays, showToast, onImport }) => {
	const [importing, setImporting] = useState(false)
	const [text, setText] = useState('')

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

	const submit = (value: string) => {
		if (!onImport(value)) return
		setImporting(false)
		setText('')
	}

	return (
		<Card
			title={importing ? 'Import YAML' : 'Generated YAML'}
			icon={<path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />}
			actions={
				!importing && (
					<div className="flex items-center gap-2">
						<button type="button" onClick={() => setImporting(true)} className={secondaryButton}>
							Import
						</button>
						<button type="button" onClick={copy} className={primaryButton}>
							Copy YAML
						</button>
						<button type="button" onClick={download} className={secondaryButton}>
							Download .yaml
						</button>
					</div>
				)
			}
		>
			{importing ? (
				<div className="space-y-3">
					<label htmlFor="import-yaml" className={labelClass}>
						Paste a script made with this tool, or choose its .yaml file. The settings are stored in the
						comment at the top.
					</label>
					<textarea
						id="import-yaml"
						rows={12}
						value={text}
						onChange={e => setText(e.target.value)}
						placeholder="# google-home-circadian: {...}"
						className={cn(inputClass, 'font-mono text-xs')}
					/>
					<div className="flex flex-wrap items-center gap-2">
						<button type="button" onClick={() => submit(text)} className={primaryButton}>
							Import
						</button>
						<label className={cn(secondaryButton, 'cursor-pointer focus-within:border-amber-400')}>
							Choose file
							<input
								type="file"
								accept=".yaml,.yml,.txt,text/yaml"
								className="sr-only"
								onChange={async e => {
									const file = e.target.files?.[0]
									e.target.value = ''
									if (file) submit(await file.text())
								}}
							/>
						</label>
						<button type="button" onClick={() => setImporting(false)} className={secondaryButton}>
							Cancel
						</button>
					</div>
				</div>
			) : (
				<>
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
				</>
			)}
		</Card>
	)
}
