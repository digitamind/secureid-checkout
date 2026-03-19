import { Loader } from './Loader'

/** Checkout-specific loading state. For a generic spinner, use Loader directly. */
export function LoadingState() {
  return <Loader label="Loading checkout…" data-testid="loading-state" />
}
