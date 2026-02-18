/**
 * Stripe instance and Elements options for checkout.
 * Same behavior as previous useMemo in checkout-page.
 */
import { useMemo } from 'react';
import { loadStripe } from '@stripe/stripe-js';

export function useCheckoutStripe(clientSecret) {
  const stripePromise = useMemo(() => {
    const pk = process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY;
    return pk ? loadStripe(pk) : null;
  }, []);

  const elementsOptions = useMemo(
    () => (clientSecret ? { clientSecret } : {}),
    [clientSecret]
  );

  return { stripePromise, elementsOptions };
}
