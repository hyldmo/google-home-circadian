import type { FC, PropsWithChildren, ReactNode } from 'react'
import { cn } from '~/lib/cn'

export const inputClass =
	'w-full rounded-xl border border-slate-700/70 bg-slate-900/90 px-3.5 py-2 text-sm text-white transition focus:border-amber-400 focus:outline-none'
export const labelClass = 'mb-1.5 block font-medium text-slate-400 text-xs'
export const primaryButton =
	'rounded-xl bg-amber-500 px-3.5 py-2 font-semibold text-slate-950 text-xs shadow-amber-500/20 shadow-md transition hover:bg-amber-400'
export const secondaryButton =
	'rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 font-semibold text-slate-200 text-xs transition hover:bg-slate-700'

interface CardProps extends PropsWithChildren {
	title: string
	icon: ReactNode
	actions?: ReactNode
	subtitle?: string
}

export const Card: FC<CardProps> = ({ title, icon, actions, subtitle, children }) => (
	<section className="studio-card rounded-2xl p-5 shadow-xl sm:p-6">
		<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
			<div>
				<h2 className="flex items-center gap-2 font-semibold text-slate-200 text-sm uppercase tracking-wider">
					<svg
						className="h-4 w-4 text-amber-400"
						fill="none"
						viewBox="0 0 24 24"
						stroke="currentColor"
						strokeWidth={2}
						aria-hidden="true"
					>
						{icon}
					</svg>
					{title}
				</h2>
				{subtitle && <p className="mt-0.5 text-slate-400 text-xs">{subtitle}</p>}
			</div>
			{actions}
		</div>
		{children}
	</section>
)

interface CommitInputProps {
	id?: string
	type: 'time' | 'text' | 'number'
	min?: number
	max?: number
	placeholder?: string
	value: string
	onCommit: (value: string) => void
	className?: string
	'aria-label'?: string
}

/** Commits on blur or Enter, so half-typed times and hex codes don't reshuffle keyframes mid-edit. */
export const CommitInput: FC<CommitInputProps> = ({ value, onCommit, className, ...props }) => (
	<input
		{...props}
		key={value}
		defaultValue={value}
		className={cn(inputClass, className)}
		onBlur={e => {
			if (e.target.value && e.target.value !== value) onCommit(e.target.value)
			// Show the committed value again; a rejected or clamped edit would otherwise stay on screen.
			e.target.value = value
		}}
		onKeyDown={e => {
			if (e.key === 'Enter') e.currentTarget.blur()
		}}
	/>
)

interface ToggleProps {
	id: string
	checked: boolean
	onChange: (checked: boolean) => void
	title: string
	hint: ReactNode
}

export const Toggle: FC<ToggleProps> = ({ id, checked, onChange, title, hint }) => (
	<label
		htmlFor={id}
		className="flex cursor-pointer select-none items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3 transition hover:border-slate-700"
	>
		<div className="flex items-center gap-2.5">
			<input
				id={id}
				type="checkbox"
				checked={checked}
				onChange={e => onChange(e.target.checked)}
				className="h-4 w-4 shrink-0 cursor-pointer rounded accent-amber-500"
			/>
			<div>
				<div className="font-medium text-slate-200 text-xs">{title}</div>
				<div className="text-[11px] text-slate-500">{hint}</div>
			</div>
		</div>
		<span
			className={cn(
				'rounded-md border px-2 py-0.5 font-mono font-semibold text-[10px]',
				checked
					? 'border-amber-500/30 bg-amber-500/20 text-amber-300'
					: 'border-slate-700 bg-slate-800 text-slate-400'
			)}
		>
			{checked ? 'ON' : 'OFF'}
		</span>
	</label>
)
