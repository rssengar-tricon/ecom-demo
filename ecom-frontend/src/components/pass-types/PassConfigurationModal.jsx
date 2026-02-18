import { useEffect } from 'react';
import PassTypes from './PassTypes';
import PropTypes from 'prop-types';

const PassConfigurationModal = ({
  isOpen,
  onClose,
  title = '',
  description = '',
  passData = {},
  price = null,
  originalPrice = null,
  currency = 'USD',
  rawOptions = [],
  rawAddOns = [],
  activeCurrency = 'USD',
  isMultiOption = false,
  selectedOptions = [],
  onOptionChange,
  selectedAddOns = {},
  onSelectionChange,
  onAddToBasket,
  buttonText = 'Update pass',
  disabled = false,
  quantity = 1,
  onQuantityChange,
  buttonDisabled = false,
  hidePassDetails = false,
  showOptions = true,
  showAddOns = true,
}) => {
  // Prevent background scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isOpen]);

  // Return null if modal is not open
  if (!isOpen) return null;

  const handleBackdropClick = (e) => {
    // Close only if clicking the backdrop itself, not child elements
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // Format price if provided
  const formatPrice = (amount, curr = currency) => {
    if (amount === null || amount === undefined) return '';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: curr
    }).format(amount / 100);
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[1100] p-4"
      onClick={handleBackdropClick}
      role="presentation"
    >
      {/* Modal Container - Reduced width to match screenshot (max-w-[460px]) */}
      <div
        className="bg-white rounded-lg shadow-2xl w-full max-w-[460px] flex flex-col relative max-h-[90vh] overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        {/* Close Button - Absolute Positioned */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 transition-colors p-1 z-20"
          aria-label="Close modal"
          type="button"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {/* Scrollable Content Wrapper */}
        <div className="overflow-y-auto flex-1" style={{ padding: '32px' }}>
          {/* Content - PassTypes (Minimal) */}
          <div>
            <PassTypes
              rawOptions={rawOptions}
              rawAddOns={rawAddOns}
              activeCurrency={activeCurrency}
              isMultiOption={isMultiOption}
              selectedOptions={selectedOptions}
              onOptionChange={onOptionChange}
              selectedAddOns={selectedAddOns}
              onSelectionChange={onSelectionChange}
              onAddToBasket={onAddToBasket}
              buttonText={buttonText}
              disabled={false}
              quantity={quantity}
              onQuantityChange={onQuantityChange}
              minimal={true}
              className="!p-0 !border-0 !shadow-none"
              formName="mobile-options"
              buttonDisabled={buttonDisabled}
              showPassConfigurationText={hidePassDetails}
              hidePassDetails={hidePassDetails}
              passName={title}
              passPrice={formatPrice(price)}
              passOriginalPrice={originalPrice ? formatPrice(originalPrice) : ''}
              passDateRange={description}
              showOptions={showOptions}
              showAddOns={showAddOns}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

PassConfigurationModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.string,
  description: PropTypes.string,
  passData: PropTypes.object,
  price: PropTypes.number,
  originalPrice: PropTypes.number,
  currency: PropTypes.string,
  rawOptions: PropTypes.array,
  rawAddOns: PropTypes.array,
  activeCurrency: PropTypes.string,
  isMultiOption: PropTypes.bool,
  selectedOptions: PropTypes.array,
  onOptionChange: PropTypes.func,
  selectedAddOns: PropTypes.object,
  onSelectionChange: PropTypes.func,
  onAddToBasket: PropTypes.func,
  buttonText: PropTypes.string,
  disabled: PropTypes.bool,
  quantity: PropTypes.number,
  onQuantityChange: PropTypes.func,
  hidePassDetails: PropTypes.bool,
  showOptions: PropTypes.bool,
  showAddOns: PropTypes.bool,
};

export default PassConfigurationModal;
