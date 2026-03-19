import { useNavigate } from 'react-router-dom'

export function NotFoundPage() {
  const navigate = useNavigate()

  const handleGoHome = () => {
    navigate('/', { replace: true })
  }

  const handleGoBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back()
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <main className="max-w-[420px] mx-auto mt-16 px-4">
      <section role="alert" aria-live="polite" className="text-center">
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm px-6 pt-16 sm:pt-18 pb-8">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-securepay-50 border border-securepay-200 flex items-center justify-center">
            <span className="text-securepay-700 font-semibold text-xl" aria-hidden="true">
              404
            </span>
          </div>

          <h1 className="mt-5 text-lg font-semibold text-zinc-900">Page not found</h1>
          <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
            The page you’re looking for doesn’t exist or the link is incorrect.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleGoHome}
              className="w-full sm:w-auto py-2.5 px-5 text-base rounded-lg font-medium bg-securepay-600 text-white border-0 cursor-pointer transition-colors hover:bg-securepay-700 focus:outline-none focus:ring-2 focus:ring-securepay-500 focus:ring-offset-1"
              data-testid="notfound-home"
            >
              Go to home
            </button>
            <button
              type="button"
              onClick={handleGoBack}
              className="w-full sm:w-auto py-2.5 px-5 text-base rounded-lg font-medium bg-white text-securepay-700 border border-securepay-200 rounded-lg cursor-pointer transition-colors hover:bg-securepay-50 hover:border-securepay-300 focus:outline-none focus:ring-2 focus:ring-securepay-500 focus:ring-offset-1"
              data-testid="notfound-back"
            >
              Go back
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}

