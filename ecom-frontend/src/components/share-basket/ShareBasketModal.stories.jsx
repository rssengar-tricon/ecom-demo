import React, { useState } from 'react';
import ShareBasketModal from './ShareBasketModal';
import { mockUserDetails } from './mockData';

const meta = {
  title: 'ShareBasket/ShareBasketModal',
  component: ShareBasketModal,
  parameters: {
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
};

export default meta;

// Interactive wrapper component
const ModalWrapper = ({ userDetails, basketData, initialOpen = false }) => {
  const [isOpen, setIsOpen] = useState(initialOpen);
  const [toastMessage, setToastMessage] = useState('');

  const handleShare = async (data) => {
    console.log('Share data:', data);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    setToastMessage('Basket shared successfully!');
    setTimeout(() => setToastMessage(''), 3000);
  };

  const handleError = (error) => {
    console.error('Error:', error);
    setToastMessage(`Error: ${error}`);
    setTimeout(() => setToastMessage(''), 5000);
  };

  return (
    <>
      {/* Share Basket Modal */}
      <ShareBasketModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        basketData={basketData}
        userDetails={userDetails}
        onShare={handleShare}
        onError={handleError}
      />

      {/* Toast notification - Same as cart page */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          backgroundColor: toastMessage.includes('Error') ? '#ef4444' : '#10b981',
          color: 'white',
          padding: '12px 24px',
          borderRadius: '6px',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
          zIndex: 1000,
        }}>
          {toastMessage}
        </div>
      )}
      
      {/* Small trigger button if modal is closed */}
      {!isOpen && (
        <div style={{ padding: '20px' }}>
          <button
            onClick={() => setIsOpen(true)}
            style={{
              padding: '8px 16px',
              backgroundColor: '#1f2937',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            Open Modal
          </button>
        </div>
      )}
    </>
  );
};

// Default story with empty form showing placeholders - modal opens automatically
export const Default = {
  render: () => (
    <ModalWrapper 
      userDetails={null}
      basketData={null}
      initialOpen={true}
    />
  ),
};

// With user details pre-filled - modal opens automatically
export const WithUserDetails = {
  render: () => (
    <ModalWrapper 
      userDetails={mockUserDetails}
      basketData={null}
      initialOpen={true}
    />
  ),
};

// With pre-filled message - modal opens automatically
export const WithMessage = {
  render: () => {
    const userWithMessage = {
      ...mockUserDetails,
      defaultMessage: `Hi, [Colleague First Name]

I'd like to attend Single Family Rental West. Please take a look at my basket and the event website in the link below.

Thanks,
Jane Smith`
    };
    
    return (
      <ModalWrapper 
        userDetails={userWithMessage}
        basketData={null}
        initialOpen={true}
      />
    );
  },
};

// Send to myself checked - modal opens automatically
export const SendToMyself = {
  render: () => {
    const [isOpen, setIsOpen] = useState(true);
    const [toastMessage, setToastMessage] = useState('');

    return (
      <>
        <ShareBasketModal
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          basketData={null}
          userDetails={mockUserDetails}
          onShare={(data) => {
            console.log('Share data:', data);
            setToastMessage('Basket shared successfully!');
            setTimeout(() => setToastMessage(''), 3000);
          }}
          onError={(error) => {
            console.error('Error:', error);
            setToastMessage(`Error: ${error}`);
            setTimeout(() => setToastMessage(''), 5000);
          }}
        />
        
        {toastMessage && (
          <div style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            backgroundColor: toastMessage.includes('Error') ? '#ef4444' : '#10b981',
            color: 'white',
            padding: '12px 24px',
            borderRadius: '6px',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            zIndex: 1000,
          }}>
            {toastMessage}
          </div>
        )}
        
        {!isOpen && (
          <div style={{ padding: '20px' }}>
            <button
              onClick={() => setIsOpen(true)}
              style={{
                padding: '8px 16px',
                backgroundColor: '#1f2937',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '14px',
              }}
            >
              Open Modal
            </button>
          </div>
        )}
      </>
    );
  },
};

// Mobile view - modal opens automatically
export const MobileView = {
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
  render: () => (
    <ModalWrapper 
      userDetails={mockUserDetails}
      basketData={null}
      initialOpen={true}
    />
  ),
};
