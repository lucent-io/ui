import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import type { AgentConfig } from '@/lib/api'

type TimeoutField = 'event_timeout_seconds' | 'task_timeout_seconds'

export function TaskTimeoutFields({ config, onChange }: {
  config: AgentConfig
  onChange: (field: TimeoutField, value: string) => void
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field>
        <FieldLabel htmlFor="event_timeout_seconds">无进度超时（秒）</FieldLabel>
        <Input
          id="event_timeout_seconds" type="number" min={0.1} max={600} step={0.1}
          value={config.event_timeout_seconds ?? ''} placeholder="60"
          onChange={event => onChange('event_timeout_seconds', event.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="task_timeout_seconds">任务总时限（秒）</FieldLabel>
        <Input
          id="task_timeout_seconds" type="number" min={1} max={3599}
          value={config.task_timeout_seconds ?? ''} placeholder="600"
          onChange={event => onChange('task_timeout_seconds', event.target.value)}
        />
      </Field>
    </div>
  )
}
