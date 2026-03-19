import { Routes, Route, Outlet } from 'react-router-dom'
import { CheckoutPage } from './pages/CheckoutPage'
import { Checkout3DSReturnPage } from './pages/Checkout3DSReturnPage'
import { HomePage } from './pages/HomePage'
import { PoweredBySecurePay } from './components/PoweredBySecurePay'
import { NotFoundPage } from './pages/NotFoundPage'

function Layout() {
  return (
    <div className="min-h-screen">
      {/* Mobile footer is fixed; reserve space so it never overlaps content */}
      <div className="pb-20 sm:pb-0">
        <Outlet />
        {/* Desktop footer: snug under the card, aligned to same max width */}
        <div className="hidden sm:block max-w-[460px] mx-auto px-4">
          <PoweredBySecurePay className="mt-3 flex justify-center" />
        </div>
      </div>
      {/* Mobile pinned footer */}
      <div className="sm:hidden">
        <PoweredBySecurePay />
      </div>
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/checkout/:sessionId" element={<CheckoutPage />} />
        <Route path="/checkout/:sessionId/3ds-return" element={<Checkout3DSReturnPage />} />
        <Route path="/" element={<HomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App
