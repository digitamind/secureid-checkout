import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from 'react'

export interface CardDetails {
  number: string
  expirationMonth: string
  expirationYear: string
  securityCode: string
}

export interface CardPaymentFormHandle {
  getCardDetails: () => CardDetails | null
  isValid: () => boolean
  focusFirstInvalid: () => void
}

function onlyDigits(s: string): string {
  return s.replace(/\D/g, '')
}

function luhnValid(pan: string): boolean {
  const digits = onlyDigits(pan)
  if (digits.length < 12) return false
  let sum = 0
  let alt = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = digits.charCodeAt(i) - 48
    if (alt) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
    alt = !alt
  }
  return sum % 10 === 0
}

function parseExpiry(raw: string): { mm: string; yyOrYyyy: string } {
  const d = onlyDigits(raw)
  const mm = d.slice(0, 2)
  const yy = d.slice(2, 4)
  return { mm, yyOrYyyy: yy }
}

function normalizeYear(yyOrYyyy: string): string {
  const y = onlyDigits(yyOrYyyy)
  if (y.length === 2) return `20${y}`
  return y
}

function expiryValid(mm: string, yyOrYyyy: string): boolean {
  const m = Number(mm)
  if (!Number.isFinite(m) || m < 1 || m > 12) return false
  const year = Number(normalizeYear(yyOrYyyy))
  if (!Number.isFinite(year) || year < 2000 || year > 2099) return false
  const now = new Date()
  const curYear = now.getFullYear()
  const curMonth = now.getMonth() + 1
  if (year < curYear) return false
  if (year === curYear && m < curMonth) return false
  return true
}

function cvvValid(cvv: string): boolean {
  const d = onlyDigits(cvv)
  return d.length === 3 || d.length === 4
}

function formatPanForInput(raw: string): string {
  const d = onlyDigits(raw).slice(0, 19)
  // simple grouping: 4-4-4-4-3
  const parts = []
  for (let i = 0; i < d.length; i += 4) parts.push(d.slice(i, i + 4))
  return parts.join(' ')
}

function formatExpiryForInput(raw: string): string {
  const d = onlyDigits(raw).slice(0, 4)
  if (d.length <= 2) return d
  return `${d.slice(0, 2)}/${d.slice(2)}`
}

export const CardPaymentForm = forwardRef<CardPaymentFormHandle, { disabled?: boolean }>(
  function CardPaymentForm({ disabled }, ref) {
    const [pan, setPan] = useState('')
    const [expiry, setExpiry] = useState('')
    const [cvv, setCvv] = useState('')
    const [touched, setTouched] = useState<{ pan: boolean; expiry: boolean; cvv: boolean }>({ pan: false, expiry: false, cvv: false })

    const parsedExpiry = useMemo(() => parseExpiry(expiry), [expiry])
    const mm = parsedExpiry.mm
    const yy = parsedExpiry.yyOrYyyy

    const errors = useMemo(() => {
      const panErr = pan.trim() === '' ? 'Card number is required.' : (!luhnValid(pan) ? 'Card number is invalid.' : null)
      const expErr = expiry.trim() === '' ? 'Expiry is required.' : (!expiryValid(mm, yy) ? 'Expiry is invalid.' : null)
      const cvvErr = cvv.trim() === '' ? 'Security code is required.' : (!cvvValid(cvv) ? 'Security code is invalid.' : null)
      return { panErr, expErr, cvvErr }
    }, [pan, expiry, cvv, mm, yy])

    const isValid = errors.panErr == null && errors.expErr == null && errors.cvvErr == null

    useImperativeHandle(ref, () => ({
      getCardDetails() {
        if (!isValid) return null
        return {
          number: onlyDigits(pan),
          expirationMonth: mm,
          expirationYear: normalizeYear(yy),
          securityCode: onlyDigits(cvv),
        }
      },
      isValid: () => isValid,
      focusFirstInvalid() {
        const el = document.querySelector<HTMLInputElement>(
          errors.panErr ? '#cardNumber' : errors.expErr ? '#cardExpiry' : errors.cvvErr ? '#cardCvv' : '#cardNumber'
        )
        el?.focus()
      },
    }), [isValid, pan, mm, yy, cvv, errors])

    useEffect(() => {
      if (!disabled) return
      // do not clear values automatically; just prevent editing
    }, [disabled])

    return (
      <form className="mt-4" aria-label="Card payment form" onSubmit={(e) => e.preventDefault()}>
        <div className="grid gap-3">
          <div>
            <label htmlFor="cardNumber" className="block text-sm font-medium text-zinc-700">Card number</label>
            <input
              id="cardNumber"
              name="cardNumber"
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="1234 5678 9012 3456"
              className={`mt-1 w-full rounded-lg border px-3 py-2.5 text-[15px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-securepay-500 ${touched.pan && errors.panErr ? 'border-red-300 bg-red-50' : 'border-zinc-200 bg-white'}`}
              value={pan}
              disabled={disabled}
              aria-invalid={touched.pan && errors.panErr ? 'true' : 'false'}
              aria-describedby={touched.pan && errors.panErr ? 'cardNumberError' : undefined}
              onBlur={() => setTouched((t) => ({ ...t, pan: true }))}
              onChange={(e) => setPan(formatPanForInput(e.target.value))}
            />
            {touched.pan && errors.panErr && (
              <p id="cardNumberError" className="mt-1 text-sm text-red-700">{errors.panErr}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cardExpiry" className="block text-sm font-medium text-zinc-700">Expiry</label>
              <input
                id="cardExpiry"
                name="cardExpiry"
                inputMode="numeric"
                autoComplete="cc-exp"
                placeholder="MM/YY"
                className={`mt-1 w-full rounded-lg border px-3 py-2.5 text-[15px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-securepay-500 ${touched.expiry && errors.expErr ? 'border-red-300 bg-red-50' : 'border-zinc-200 bg-white'}`}
                value={expiry}
                disabled={disabled}
                aria-invalid={touched.expiry && errors.expErr ? 'true' : 'false'}
                aria-describedby={touched.expiry && errors.expErr ? 'cardExpiryError' : undefined}
                onBlur={() => setTouched((t) => ({ ...t, expiry: true }))}
                onChange={(e) => setExpiry(formatExpiryForInput(e.target.value))}
              />
              {touched.expiry && errors.expErr && (
                <p id="cardExpiryError" className="mt-1 text-sm text-red-700">{errors.expErr}</p>
              )}
            </div>

            <div>
              <label htmlFor="cardCvv" className="block text-sm font-medium text-zinc-700">Security code</label>
              <input
                id="cardCvv"
                name="cardCvv"
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder="CVV"
                className={`mt-1 w-full rounded-lg border px-3 py-2.5 text-[15px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-securepay-500 ${touched.cvv && errors.cvvErr ? 'border-red-300 bg-red-50' : 'border-zinc-200 bg-white'}`}
                value={cvv}
                disabled={disabled}
                aria-invalid={touched.cvv && errors.cvvErr ? 'true' : 'false'}
                aria-describedby={touched.cvv && errors.cvvErr ? 'cardCvvError' : undefined}
                onBlur={() => setTouched((t) => ({ ...t, cvv: true }))}
                onChange={(e) => setCvv(onlyDigits(e.target.value).slice(0, 4))}
              />
              {touched.cvv && errors.cvvErr && (
                <p id="cardCvvError" className="mt-1 text-sm text-red-700">{errors.cvvErr}</p>
              )}
            </div>
          </div>
        </div>
      </form>
    )
  }
)

