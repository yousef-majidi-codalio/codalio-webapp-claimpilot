import { configureApi } from '@rhino-dev/rhino-react'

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
})
