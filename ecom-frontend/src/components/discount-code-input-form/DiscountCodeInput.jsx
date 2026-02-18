import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import buttonTick from '../../assets/icons/discount/buttonTick.svg';
import DiscountApplied from './DiscountApplied';

/**
 * DiscountCodeInput Component
 * 
 * A reusable component for entering and applying discount/promo codes.
 * 
 * @component
 * @example
 * // Basic usage
 * <DiscountCodeInput 
 *   onApply={(code) => console.log('Applied:', code)} 
 * />
 * 
 * @example
 * // With active codes display
 * <DiscountCodeInput 
 *   onApply={handleApplyCode}
 *   activeCodes={['SUMMER20', 'WELCOME10']}
 *   showActiveCodes={true}
 *   isLoading={false}
 * />
 */
const DiscountCodeInput = ({
  onApply,
  placeholder = '',
  buttonText = 'Apply',
  activeCodes = [],
  showActiveCodes = true,
  isLoading = false,
  disabled = false,
  value: externalValue,
  onChange: externalOnChange,
  className = '',
  inputClassName = '',
  buttonClassName = '',
  error = null,
  onClearError = null,
}) => {
  // Internal state for uncontrolled usage
  const [internalValue, setInternalValue] = useState('');

  // Use external value/onChange if provided, otherwise use internal state
  const isControlled = externalValue !== undefined;
  const inputValue = isControlled ? externalValue : internalValue;
  const setInputValue = isControlled ? externalOnChange : setInternalValue;

  const handleInputChange = (e) => {
    setInputValue(e.target.value);
    // Clear error when user starts typing
    if (error && onClearError) {
      onClearError();
    }
  };

  const handleApply = () => {
    const trimmedValue = inputValue.trim();
    if (!trimmedValue || disabled || isLoading) return;

    onApply(trimmedValue);

    // Only clear internal state if using internal state management
    if (!isControlled) {
      setInternalValue('');
    }
  };

  // Ref for click outside detection
  const containerRef = useRef(null);

  // Handle click outside to clear error
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        if (error && onClearError) {
          onClearError();
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [error, onClearError]);

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleApply();
    }
  };



  return (
    <div
      ref={containerRef}
      className={`w-full ${className}`}
    >

      {/* Input Group */}
      {(!showActiveCodes || activeCodes.length === 0) && (
        <div className="flex gap-2 w-full">
          <input
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyPress={handleKeyPress}
            placeholder={placeholder}
            disabled={disabled || isLoading}
            className={`
            flex-1 
            min-w-0
            px-3 py-2.5 
            md:px-4
            border 
            rounded-lg 
            text-sm 
            focus:outline-none 
            focus:ring-2 
            disabled:bg-gray-100 
            disabled:cursor-not-allowed
            transition-all
            ${error
                ? 'border-red-500 ring-1 ring-red-500 focus:ring-red-500 focus:border-red-500'
                : 'border-gray-300 ring-1 ring-transparent'}
            ${inputClassName}
          `}
            aria-invalid={!!error}
            aria-label="Discount code input"
          />
          <button
            onClick={handleApply}
            disabled={!inputValue.trim() || disabled || isLoading}
            className={`
            px-4 py-2.5 
            md:px-6
            bg-black 
            text-white 
            rounded-lg 
            text-sm 
            font-medium 
            hover:bg-gray-800 
            focus:outline-none 
            focus:ring-2 
            focus:ring-offset-2 
            focus:ring-gray-900
            disabled:bg-gray-300 
            disabled:cursor-not-allowed
            transition-all
            min-w-[80px]
            md:min-w-[100px]
            flex-shrink-0
            ${buttonClassName}
          `}
            aria-label="Apply discount code"
          >
            {isLoading ? (
              <span className="flex items-center justify-center">
                <svg
                  className="animate-spin h-4 w-4 mr-2"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Applying...
              </span>
            ) : (
              buttonText
            )}
          </button>
        </div>
      )}

      {/* Error Message - Below Input */}
      {error && (
        <div className="mt-2 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Applied Codes - Below Input */}
      {showActiveCodes && activeCodes.length > 0 && (
        <div className="mt-3 space-y-2">
          {activeCodes.map((codeInfo, index) => (
            <DiscountApplied
              key={index}
              code={typeof codeInfo === 'string' ? codeInfo : codeInfo.code}
              discount={typeof codeInfo === 'object' && codeInfo.discount ? codeInfo.discount : '-'}
              onRemove={typeof codeInfo === 'object' ? codeInfo.onRemove : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
};

DiscountCodeInput.propTypes = {
  /** Callback function when apply button is clicked. Receives the discount code as parameter */
  onApply: PropTypes.func.isRequired,

  /** Placeholder text for the input field */
  placeholder: PropTypes.string,

  /** Text to display on the apply button */
  buttonText: PropTypes.string,

  /** Array of active discount codes to display (can be strings or objects with code, discount, and onRemove) */
  activeCodes: PropTypes.arrayOf(
    PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.shape({
        code: PropTypes.string.isRequired,
        discount: PropTypes.string,
        onRemove: PropTypes.func,
      }),
    ])
  ),

  /** Whether to show active codes section */
  showActiveCodes: PropTypes.bool,

  /** Loading state for async operations */
  isLoading: PropTypes.bool,

  /** Disabled state for the component */
  disabled: PropTypes.bool,

  /** Controlled value for the input (makes component controlled) */
  value: PropTypes.string,

  /** onChange handler for controlled input */
  onChange: PropTypes.func,

  /** Additional CSS classes for the container */
  className: PropTypes.string,

  /** Additional CSS classes for the input field */
  inputClassName: PropTypes.string,

  /** Additional CSS classes for the button */
  buttonClassName: PropTypes.string,

  /** Error message to display */
  error: PropTypes.string,

  /** Callback to clear error message */
  onClearError: PropTypes.func,
};

export default DiscountCodeInput;
