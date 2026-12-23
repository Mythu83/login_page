
import { useEffect, useRef, useState } from 'react'

type Props = {
  email: string
  onVerify: (otp: string) => void
  onResend: () => void
}

export default function OtpVerification({
  email,
  onVerify,
  onResend,
}: Props) {
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [timeLeft, setTimeLeft] = useState(60)
  const [error, setError] = useState('')
  const inputs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (timeLeft <= 0) return

    const timer = setTimeout(() => {
      setTimeLeft((time) => time - 1)
    }, 1000)

    return () => clearTimeout(timer)
  }, [timeLeft])

  function handleChange(value: string, index: number) {
    if (!/^\d?$/.test(value)) return

    const updated = [...otp]
    updated[index] = value
    setOtp(updated)
    setError('')

    if (value && index < 5) {
      inputs.current[index + 1]?.focus()
    }
  }

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLInputElement>,
    index: number
  ) {
    if (event.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    const enteredOtp = otp.join('')

    if (enteredOtp.length !== 6) {
      setError('Please enter the complete 6-digit OTP.')
      return
    }

    onVerify(enteredOtp)
  }

  function handleResend() {
    setOtp(['', '', '', '', '', ''])
    setTimeLeft(60)
    setError('')
    onResend()
    inputs.current[0]?.focus()
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f6f2] px-4">
      <section className="w-full max-w-md rounded-2xl border border-[#e7e8e2] bg-white p-8 shadow-lg">

        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl bg-[#eef2eb] text-[#344538]">
            ✉
          </div>

          <h1 className="text-2xl font-semibold text-[#252821]">
            Verify your email
          </h1>

          <p className="mt-3 text-sm text-[#85887e]">
            Enter the 6-digit verification code sent to
          </p>

          <p className="mt-1 text-sm font-semibold text-[#344538]">
            {email}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="flex justify-center gap-2">
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(element) => {
                  inputs.current[index] = element
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(event) =>
                  handleChange(event.target.value, index)
                }
                onKeyDown={(event) =>
                  handleKeyDown(event, index)
                }
                className="h-12 w-11 rounded-lg border border-[#e2e5de] text-center text-xl font-semibold outline-none focus:border-[#829477] focus:ring-2 focus:ring-[#829477]/20"
              />
            ))}
          </div>

          {error && (
            <p className="mt-3 text-center text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="mt-7 h-12 w-full rounded-xl bg-[#26352c] text-sm font-semibold text-white hover:bg-[#34463a]"
          >
            Verify OTP
          </button>
        </form>

        <div className="mt-5 text-center text-sm text-[#85887e]">
          {timeLeft > 0 ? (
            <p>
              Resend OTP in <strong>{timeLeft}s</strong>
            </p>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              className="font-semibold text-[#52664b]"
            >
              Resend OTP
            </button>
          )}
        </div>

      </section>
    </main>
  )
}
