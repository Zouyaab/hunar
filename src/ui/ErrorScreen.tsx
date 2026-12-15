import { Component, type ReactNode } from 'react'
import { resetDemo } from '../data/db'

/** If any screen crashes, offer a way back instead of a blank page. */
export class ErrorScreen extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })

  render() {
    if (!this.state.failed) return this.props.children
    const button = 'mt-5 mr-3 min-h-11 rounded-lg px-4 font-semibold'
    return (
      <main className="mx-auto max-w-lg px-4 py-24">
        <h1 className="text-3xl">This page stopped working</h1>
        <p className="mt-3 text-muted">Reload to try again. If it keeps happening, reset the demo data.</p>
        <button type="button" className={`${button} bg-ink text-bg`} onClick={() => location.reload()}>Reload</button>
        <button type="button" className={`${button} bg-sunken`} onClick={() => { resetDemo(); location.assign('/') }}>Reset demo data</button>
      </main>
    )
  }
}
