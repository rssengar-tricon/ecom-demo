import { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import PaymentInputForm from './PaymentInputForm';

const stripePromise = loadStripe('pk_test_51ScJgGCbMxaRpcxTtQWOV8EAnLXyuKQn7jpbxpbqb6BAZdGXLZ3jsYwoA96DiLOsV1fVpKLqMZE0sNGDJJPRuu9N00EwMjW8sy');

const elementsOptions = {
  locale: 'en',
  appearance: {
    theme: 'stripe',
    variables: {
      colorPrimary: '#667085',
      spacingUnit: '4px',
      borderRadius: '4px',
      fontFamily: 'Nano Sans, sans-serif',
      fontWeightNormal: '400',
    },
    rules: {
      '.CardNumberElement': {
        paddingRight: '40px',
      },
    },
  },
};

const meta = {
  title: 'Components/PaymentInputForm',
  component: PaymentInputForm,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: 'A secure payment form component using Stripe\'s CardElement components for PCI DSS compliance. Collects cardholder name and card details via Stripe Elements, tokenizes the payment method, and returns only the secure paymentMethodId to prevent exposure of raw card data.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    onPaymentSubmit: { 
      action: 'payment submitted',
      description: 'Callback function triggered when the "Pay now" button is clicked. Receives paymentMethodId (secure token) and nameOnCard only - no raw card data.',
    },
  },
  decorators: [
    (Story) => (
      <Elements stripe={stripePromise} options={elementsOptions}>
        <Story />
      </Elements>
    ),
  ],
};

export default meta;

export const Default = {
  args: {
    onPaymentSubmit: (formData) => {
      console.log('Payment data submitted (secure):', formData);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Default state of the secure payment form with all fields empty. The "Pay now" button is disabled until the cardholder name is entered, card details are valid, and the Terms & Conditions checkbox is checked. Uses Stripe Elements for secure card data handling.',
      },
    },
  },
};

export const WithPrefilledData = {
  args: {
    onPaymentSubmit: (formData) => {
      console.log('Payment data submitted (secure):', formData);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Shows the form ready to accept card input. Cardholder name can be pre-filled, but card details are always collected securely via Stripe Elements.',
      },
    },
  },
};

export const Interactive = {
  render: (args) => {
    const [submissions, setSubmissions] = useState([]);

    const handleSubmit = (formData) => {
      console.log('Secure payment method created:', formData);
      setSubmissions(prev => [...prev, { ...formData, timestamp: new Date().toLocaleTimeString() }]);
    };

    return (
      <div>
        <PaymentInputForm {...args} onPaymentSubmit={handleSubmit} />
        {submissions.length > 0 && (
          <div className="mt-8 p-4 bg-green-50 border border-green-200 rounded-lg">
            <h4 className="font-bold text-green-900 mb-2">Successful Payments (Secure):</h4>
            <ul className="text-sm text-green-800">
              {submissions.map((sub, idx) => (
                <li key={idx} className="mb-1">
                  {sub.nameOnCard} - {sub.timestamp} (Payment Method ID: {sub.paymentMethodId.slice(0, 20)}...)
                </li>
              ))}
            </ul>
            <p className="text-xs text-green-700 mt-2 italic">Note: Only the secure paymentMethodId is logged. Raw card data is never exposed.</p>
          </div>
        )}
      </div>
    );
  },
  args: {
    onPaymentSubmit: () => {},
  },
  parameters: {
    docs: {
      description: {
        story: 'Interactive example using Stripe Elements for secure card collection. Submit the form to see how only the secure paymentMethodId is returned - raw card data is never exposed to the application.',
      },
    },
  },
};

export const TermsNotAccepted = {
  args: {
    onPaymentSubmit: (formData) => {
      console.log('Payment data submitted (secure):', formData);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Shows the form with card details ready but the Terms & Conditions checkbox unchecked. The "Pay now" button remains disabled until the checkbox is checked.',
      },
    },
  },
};

export const WithSecurityCodeHint = {
  args: {
    onPaymentSubmit: (formData) => {
      console.log('Payment data submitted (secure):', formData);
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'Demonstrates the security code help tooltip that appears when users click the help icon next to the security code field. The tooltip explains where to find the CVV on different card types.',
      },
    },
  },
};
