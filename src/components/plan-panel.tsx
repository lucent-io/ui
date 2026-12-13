'use client'

import { cn } from '@/lib/utils'
import { useState } from 'react'
import { Check, ChevronDown, ChevronUp, CircleX, Clock, Loader2, SkipForward, Square, Pause } from 'lucide-react'
import type { PlanStep, SessionStatus } from '@/lib/api/types'

export interface PlanPanelProps {
  className?: string
  /** 计划步骤列表（来自事件列表中的 plan 事件） */
  steps?: PlanStep[]
  sessionStatus: SessionStatus
}

export function PlanPanel({ className, steps = [], sessionStatus }: PlanPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  if (steps.length === 0) return null

  const completedCount = steps.filter((s) => s.status === 'completed').length
  const totalCount = steps.length
  const currentStep =
    steps.find((step) => step.status === 'running') ??
    steps.find((step) => step.status === 'pending') ??
    steps[steps.length - 1]

  return (
    <section className={cn('rounded-lg border bg-white', className)} aria-label="任务进度">
      <button
        type="button"
        aria-expanded={isExpanded}
        aria-label={isExpanded ? '折叠任务进度' : '展开任务进度'}
        className="flex h-9 w-full items-center gap-2.5 px-3 text-left text-sm text-gray-600"
        onClick={() => setIsExpanded(value => !value)}
      >
        <Clock className="size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">{isExpanded ? '任务进度' : currentStep.description}</span>
        <span className="shrink-0 text-xs tabular-nums" aria-label={`已完成 ${completedCount} 项，共 ${totalCount} 项`}>
          {completedCount} / {totalCount}
        </span>
        {isExpanded ? <ChevronDown className="size-4 shrink-0" /> : <ChevronUp className="size-4 shrink-0" />}
      </button>
      {isExpanded && (
        <ul className="max-h-[min(33dvh,24rem)] overflow-y-auto border-t px-3 py-1 text-sm text-gray-600">
          {steps.map(step => <PlanStepRow key={step.id} step={step} sessionStatus={sessionStatus} />)}
        </ul>
      )}
    </section>
  )
}

function PlanStepRow({ step, sessionStatus }: { step: PlanStep; sessionStatus: SessionStatus }) {
  const state = step.status === 'running' && sessionStatus !== 'running' ? sessionStatus : step.status
  const [Icon, label] = {
    completed: [Check, '已完成'],
    running: [Loader2, '执行中'],
    failed: [CircleX, '失败'],
    skipped: [SkipForward, '已跳过'],
    pending: [Clock, '未开始'],
    stopped: [Square, '已停止'],
    waiting: [Pause, '等待回复'],
  }[state] as [typeof Check, string]

  return (
    <li className="flex items-start gap-2.5 py-2">
      <Icon className={cn('mt-0.5 size-4 shrink-0', state === 'running' && 'motion-safe:animate-spin')} aria-hidden="true" />
      <span className="min-w-0 flex-1 wrap-anywhere">{step.description}</span>
      <span className="shrink-0 text-xs">{label}</span>
    </li>
  )
}
