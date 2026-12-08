import { QueryClient } from '@tanstack/react-query'
import { configureApi, events, storage } from '@rhino-dev/rhino-react'

export const queryClient = new QueryClient()

function clearStaleSessionStorage(emitOrgChange = true) {
  storage.removeItem('token')
  storage.removeItem('user')
  storage.removeItem('organization_slug')
  storage.removeItem('last_organization')
  storage.removeItem('route_group')
  storage.removeItem('claimpilot_session_user')
  events.emit('token', null)
  if (emitOrgChange) {
    events.emit('organization_slug', null)
    events.emit('route_group', null)
  }
}

// If a stored session is missing a token or a user record with an id (for
// example, a leftover `organization_slug` after a 401 or a legacy login), clear
// it up front so public pages never query tenant endpoints without auth and
// role resolution always has `user.id`.
const initialToken = storage.getItem('token')
const initialUserRaw = storage.getItem('user')
let hasValidUserId = false
if (initialUserRaw) {
  try {
    const parsed = JSON.parse(initialUserRaw) as { id?: unknown }
    hasValidUserId = typeof parsed?.id === 'number'
  } catch {
    hasValidUserId = false
  }
}
if (!initialToken || !hasValidUserId) {
  clearStaleSessionStorage()
}

// Side-effect module, imported FIRST in main.tsx.
//
// The Rhino v4 hooks build `/api/{organization_slug}/{model}` URLs from the org
// slug stored by `setOrganization`, and the auth hooks post to `/api/auth/*`.
// Everything is same-origin through the Vite proxy, so the base URL is `/api`
// and no host or port is baked in.
configureApi({
  baseURL: '/api',
  tenancy: 'path',
  withCredentials: false,
  onUnauthorized: () => {
    clearStaleSessionStorage(false)
    if (typeof window !== 'undefined' && window.location) {
      const path = window.location.pathname
      const isPublic =
        path === '/' ||
        path === '/login' ||
        path === '/register' ||
        path.startsWith('/auth/')
      if (!isPublic) {
        window.location.replace('/login')
      }
    }
  },
})
