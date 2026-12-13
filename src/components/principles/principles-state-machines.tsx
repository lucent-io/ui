import {ArrowRight, GitBranch, Workflow} from 'lucide-react'
import {flowStates, sessionStates} from './principles-data'

function StateCard({title, states}: {title: string; states: ReadonlyArray<readonly [string, string]>}) {
  const isSession = title === '会话状态机'
  const transitions = isSession ? [
    ['PENDING', 'RUNNING'],
    ['RUNNING', 'WAITING / COMPLETED / FAILED / STOPPED'],
    ['WAITING', 'RUNNING（回复后续跑）'],
  ] : [
    ['PLANNING', 'EXECUTING'],
    ['EXECUTING', 'UPDATING（继续执行） / SUMMARIZING（结束执行）'],
    ['SUMMARIZING', 'COMPLETED'],
  ]

  return (
    <div>
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-zinc-800">
        {isSession ? <GitBranch className="size-4" /> : <Workflow className="size-4" />}{title}
      </h2>
      <ul className="mb-4 grid gap-2 border-b pb-4 font-mono text-xs text-zinc-700">
        {transitions.map(([from, to]) => (
          <li key={from} className="flex items-start gap-2">
            <span>{from}</span><ArrowRight className="size-4 shrink-0" /><span>{to}</span>
          </li>
        ))}
      </ul>
      <dl className="grid gap-3">
        {states.map(([name, body]) => (
          <div key={name} className="grid gap-2 md:grid-cols-[120px_1fr]">
            <dt className="font-mono text-xs font-semibold text-zinc-700">{name}</dt>
            <dd className="text-sm leading-6 text-zinc-600">{body}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export function PrinciplesStateMachines() {
  return <section className="grid gap-5 xl:grid-cols-2"><StateCard title="会话状态机" states={sessionStates}/><StateCard title="PlannerReActFlow 状态机" states={flowStates}/></section>
}
