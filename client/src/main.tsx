import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
// Must be the first import: configureApi() has to run before any hook renders.
import './lib/api'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '@rhino-dev/rhino-react'
import './index.css'
import App from './App.tsx'

const queryClient = new QueryClient()

class BootstrapErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ClaimPilot runtime error:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
          <div className="max-w-lg w-full rounded-xl border border-destructive/40 bg-card p-6 shadow-md flex flex-col gap-3">
            <h1 className="text-lg font-bold text-destructive">Application Error</h1>
            <p className="text-xs text-muted-foreground">
              {this.state.error.message || 'An unexpected error occurred while rendering ClaimPilot.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="w-fit rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
            >
              Reload ClaimPilot
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function mountApp() {
  const rootEl = document.getElementById('root')
  if (!rootEl) return
  try {
    createRoot(rootEl).render(
      <StrictMode>
        <BootstrapErrorBoundary>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <App />
            </AuthProvider>
          </QueryClientProvider>
        </BootstrapErrorBoundary>
      </StrictMode>,
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    rootEl.innerHTML = `<div style="padding:24px;font-family:sans-serif"><h1>ClaimPilot failed to start</h1><p>${message}</p></div>`
  }
}

mountApp()
