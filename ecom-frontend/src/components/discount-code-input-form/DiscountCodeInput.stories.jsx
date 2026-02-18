import { useState } from 'react';
import DiscountCodeInput from './DiscountCodeInput';

// Storybook metadata
export default {
  title: 'Components/Common/DiscountCodeInput',
  component: DiscountCodeInput,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: 'A reusable discount code input component with apply button, supporting both controlled and uncontrolled modes.',
      },
    },
  },
  argTypes: {
    onApply: { action: 'applied' },
    onChange: { action: 'changed' },
    onClearError: { action: 'error cleared' },
    placeholder: {
      control: 'text',
      description: 'Placeholder text for the input field',
    },
    buttonText: {
      control: 'text',
      description: 'Text displayed on the apply button',
    },
    activeCodes: {
      control: 'object',
      description: 'Array of active discount codes to display',
    },
    showActiveCodes: {
      control: 'boolean',
      description: 'Toggle visibility of active codes section',
    },
    isLoading: {
      control: 'boolean',
      description: 'Loading state for async operations',
    },
    disabled: {
      control: 'boolean',
      description: 'Disabled state for the component',
    },
    error: {
      control: 'text',
      description: 'Error message to display',
    },
  },
  tags: ['autodocs'],
};

// Default story - Basic usage (uncontrolled)
export const Default = {
  args: {
    placeholder: 'Enter discount code',
    buttonText: 'Apply',
  },
};

// With active codes displayed
export const WithActiveCodes = {
  args: {
    placeholder: 'Enter discount code',
    buttonText: 'Apply',
    activeCodes: ['SUMMER20', 'WELCOME10'],
    showActiveCodes: true,
  },
};

// Loading state
export const Loading = {
  args: {
    placeholder: 'Enter discount code',
    buttonText: 'Apply',
    isLoading: true,
    activeCodes: ['DISCOUNT15'],
  },
};

// Disabled state
export const Disabled = {
  args: {
    placeholder: 'Enter discount code',
    buttonText: 'Apply',
    disabled: true,
  },
};

// With error message
export const WithError = {
  args: {
    placeholder: 'Enter discount code',
    buttonText: 'Apply',
    error: 'Invalid discount code. Please try again.',
    activeCodes: ['VALID20'],
  },
};

// Custom styling
export const CustomStyling = {
  args: {
    placeholder: 'Got a promo code?',
    buttonText: 'Apply Code',
    className: 'max-w-md mx-auto',
    inputClassName: 'bg-gray-50',
    buttonClassName: 'bg-blue-600 hover:bg-blue-700',
  },
};

// Multiple active codes
export const MultipleActiveCodes = {
  args: {
    placeholder: 'Add another code',
    buttonText: 'Apply',
    activeCodes: ['EARLYBIRD', 'FLASH25', 'LOYALTY10', 'NEWUSER15'],
    showActiveCodes: true,
  },
};

// Controlled component example
export const Controlled = {
  render: (args) => {
    const [value, setValue] = useState('');
    const [codes, setCodes] = useState(['EXISTING10']);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleApply = (code) => {
      setLoading(true);
      setError(null);

      // Simulate API call
      setTimeout(() => {
        if (code === 'INVALID') {
          setError('This discount code is not valid');
          setLoading(false);
        } else if (codes.includes(code)) {
          setError('This code has already been applied');
          setLoading(false);
        } else {
          setCodes([...codes, code]);
          setValue('');
          setLoading(false);
        }
      }, 1000);
    };

    return (
      <div className="max-w-md">
        <h3 className="text-lg font-semibold mb-4">Controlled Component Demo</h3>
        <p className="text-sm text-gray-600 mb-4">
          Try codes like "SAVE20" or "INVALID" (for error)
        </p>
        <DiscountCodeInput
          {...args}
          value={value}
          onChange={setValue}
          onApply={handleApply}
          activeCodes={codes}
          error={error}
          onClearError={() => setError(null)}
          isLoading={loading}
        />
      </div>
    );
  },
  args: {
    placeholder: 'Enter discount code',
    buttonText: 'Apply',
    showActiveCodes: true,
  },
};

// Real-world checkout example
export const CheckoutExample = {
  render: (args) => {
    const [value, setValue] = useState('');
    const [codes, setCodes] = useState([]);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const validCodes = {
      'SAVE10': 10,
      'SUMMER20': 20,
      'FLASH15': 15,
    };

    const handleApply = (code) => {
      setLoading(true);
      setError(null);

      // Simulate API validation
      setTimeout(() => {
        const upperCode = code.toUpperCase();
        
        if (!validCodes[upperCode]) {
          setError('Invalid discount code');
          setLoading(false);
        } else if (codes.includes(upperCode)) {
          setError('Code already applied');
          setLoading(false);
        } else {
          setCodes([...codes, upperCode]);
          setValue('');
          setLoading(false);
        }
      }, 800);
    };

    const subtotal = 100;
    const discount = codes.reduce((sum, code) => sum + (validCodes[code] || 0), 0);
    const total = subtotal - discount;

    return (
      <div className="max-w-lg border rounded-lg p-6 bg-white shadow-sm">
        <h2 className="text-xl font-bold mb-4">Order Summary</h2>
        
        <div className="space-y-2 mb-4">
          <div className="flex justify-between text-sm">
            <span>Subtotal:</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-sm text-green-600">
              <span>Discount:</span>
              <span>-${discount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-lg border-t pt-2">
            <span>Total:</span>
            <span>${total.toFixed(2)}</span>
          </div>
        </div>

        <div className="mt-6">
          <h3 className="text-sm font-semibold mb-2">Discount Code</h3>
          <p className="text-xs text-gray-500 mb-3">
            Valid codes: SAVE10, SUMMER20, FLASH15
          </p>
          <DiscountCodeInput
            {...args}
            value={value}
            onChange={setValue}
            onApply={handleApply}
            activeCodes={codes}
            error={error}
            onClearError={() => setError(null)}
            isLoading={loading}
          />
        </div>
      </div>
    );
  },
  args: {
    placeholder: 'Enter discount code',
    buttonText: 'Apply',
    showActiveCodes: true,
  },
};

// Minimalist design
export const Minimalist = {
  args: {
    placeholder: 'Discount code',
    buttonText: 'Apply',
    showActiveCodes: false,
  },
};
