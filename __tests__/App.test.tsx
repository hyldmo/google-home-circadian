import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from '~/components/App'

test('preset buttons swap the whole automation', () => {
	render(<App />)
	const yaml = screen.getByTestId('yaml-output')
	expect(yaml).toHaveTextContent('Smooth Evening Wind-Down')

	fireEvent.click(screen.getByRole('button', { name: 'Sunrise wake-up' }))
	expect(yaml).toHaveTextContent('name: Sunrise Wake-Up')
	expect(yaml).toHaveTextContent('type: time.delay')
	expect(screen.getByLabelText('Start time')).toHaveValue('06:30')

	fireEvent.click(screen.getByRole('button', { name: 'Evening wind-down' }))
	expect(yaml).toHaveTextContent('Smooth Evening Wind-Down')
	expect(yaml).not.toHaveTextContent('time.delay')
})

test('importing a generated script restores its settings', () => {
	render(<App />)
	fireEvent.click(screen.getByRole('button', { name: 'Sunrise wake-up' }))
	const wakeup = screen.getByTestId('yaml-output').textContent ?? ''
	fireEvent.click(screen.getByRole('button', { name: 'Evening wind-down' }))

	fireEvent.click(screen.getByRole('button', { name: 'Import' }))
	fireEvent.change(screen.getByLabelText(/Paste a script/), { target: { value: wakeup } })
	fireEvent.click(screen.getByRole('button', { name: 'Import' }))

	expect(screen.getByLabelText('Start time')).toHaveValue('06:30')
	expect(screen.getByTestId('yaml-output').textContent).toBe(wakeup)
})
