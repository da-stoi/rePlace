import { Suspense } from 'react'
import PageLoader from '@/components/page-load'
import Connection from '@/components/connection/main'

export default function ConnectionPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Connection />
    </Suspense>
  )
}
