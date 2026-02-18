import React, { useState, useEffect } from 'react';
import { useToast } from '../shared/ToastContext';
import EmailForm from './EmailForm';
import { SHARE_SUCCESS_MESSAGES } from '../../constants/shareBasketConstants';

const ShareBasketModal = ({ 
  isOpen, 
  onClose, 
  basketData,
  userDetails,
  onShare,
  onError 
}) => {
  const { showSuccess } = useToast();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAllErrors, setShowAllErrors] = useState(false);

  // Initialize form with userDetails only when modal opens
  useEffect(() => {
    if (isOpen && userDetails) {
      setFormData(prev => ({
        ...prev,
        firstName: userDetails.firstName || prev.firstName,
        lastName: userDetails.lastName || prev.lastName,
        email: userDetails.email || prev.email,
      }));
    }
  }, [isOpen]); // Only run when modal opens

  // Email validation regex
  const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // Real-time validation
  const validateField = (name, value) => {
    switch (name) {
      case 'firstName':
        return value.trim() === '' ? 'First name is required' : '';
      case 'lastName':
        return value.trim() === '' ? 'Last name is required' : '';
      case 'email':
        if (value.trim() === '') return 'Email address is required';
        if (!isValidEmail(value)) return 'Please enter a valid email address';
        return '';
      default:
        return '';
    }
  };

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Validate in real-time
    const error = validateField(name, value);
    setErrors(prev => ({ ...prev, [name]: error }));
  };



  // Validate all fields
  const validateForm = () => {
    const newErrors = {
      firstName: validateField('firstName', formData.firstName),
      lastName: validateField('lastName', formData.lastName),
      email: validateField('email', formData.email),
    };

    setErrors(newErrors);
    return Object.values(newErrors).every(error => error === '');
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Show all errors on submit attempt
    setShowAllErrors(true);
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare data to send
      const shareData = {
        recipient: {
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
        },
        basket: basketData,
      };

      // Call onShare callback (parent will handle API call)
      if (onShare) {
        await onShare(shareData);
      }

      // Show success toast with recipient name
      const recipientName = `${formData.firstName} ${formData.lastName}`.trim();
      showSuccess(
        SHARE_SUCCESS_MESSAGES.BASKET_SHARED_MODAL_TITLE,
        SHARE_SUCCESS_MESSAGES.BASKET_SHARED_MODAL_MESSAGE(recipientName)
      );

      // Reset form on success
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
      });
      
      // Close modal
      onClose();
    } catch (error) {
      if (onError) {
        onError(error.message || 'Failed to share basket. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle modal close
  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  // Don't render if not open
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-lg shadow-level2 w-full max-w-[600px] border border-[#D0D5DD]">
          {/* Close button */}
          <button
            onClick={handleClose}
            disabled={isSubmitting}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 focus:outline-none disabled:opacity-50 z-10"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Modal content */}
          <div className="p-6 sm:p-8 flex flex-col gap-5">
            <div>
              <h2 className="font-aleo text-2xl sm:text-3xl font-semibold text-gray-900 mb-2">Share your basket</h2>
              <p className="text-sm text-gray-600">
                Save the basket's contents and send it to yourself or share it with someone else.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <EmailForm
                formData={formData}
                onChange={handleChange}
                errors={errors}
                showAllErrors={showAllErrors}
              />

              {/* Action buttons */}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isSubmitting}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2 bg-black text-white rounded-md hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Sending...' : 'Share basket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShareBasketModal;
