import { SessionDetailView } from '@/components/session-detail-view'

export default async function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <SessionDetailView key={id} sessionId={id} />
}
