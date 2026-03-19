import type { CheckoutSession } from '../types/session'

function formatAmount(amount: number, currency: string): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || 'USD',
    }).format(safeAmount)
  } catch {
    return `${currency || 'USD'} ${safeAmount.toFixed(2)}`
  }
}

interface SessionAmountProps {
  session: CheckoutSession
}

export function SessionAmount({ session }: SessionAmountProps) {
  return (
    <div data-testid="session-amount" className="py-1">
      <span className="block text-[0.8125rem] font-medium text-zinc-500 uppercase tracking-wide mb-1">
        Amount due
      </span>
      <span className="text-3xl font-bold tracking-tight text-slate-900" aria-label={`Amount: ${formatAmount(session.amount, session.currency)} ${session.currency}`}>
        {formatAmount(session.amount, session.currency)}
      </span>
      {session.description != null && session.description.trim() !== '' && (
        <p className="mt-3 pt-3 border-t border-zinc-200 text-[0.9375rem] text-zinc-500" data-testid="session-description">
          {session.description}
        </p>
      )}
    </div>
  )
}
