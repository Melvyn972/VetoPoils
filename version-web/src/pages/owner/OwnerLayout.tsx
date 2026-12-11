import type { ReactNode } from 'react'

import { OwnerShell } from './OwnerShell'

export function OwnerLayout({ children }: { children: ReactNode }) {
  return <OwnerShell>{children}</OwnerShell>
}
