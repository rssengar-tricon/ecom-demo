import { useState } from 'react';
import DiscountIcon from '../../assets/icons/discount-info/discount.svg';

const DiscountInfo = ({ discountBlocks = [] }) => {
  const [openDiscountId, setOpenDiscountId] = useState(null);

  if (!discountBlocks || discountBlocks.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4 w-full">
      {discountBlocks.map((block, index) => {
        const heading = block.heading || `Discount ${index + 1}`;
        const subheading = block.subheading || '';
        const bullets = block['description-bullets'] || [];
        const isOpen = openDiscountId === index;

        return (
          <div
            key={index}
            className="bg-transparent overflow-hidden transition-all duration-300 ease-in-out w-full"
            style={{
              opacity: 1,
            }}
          >
            {/* Accordion Header */}
            <button
              onClick={() => setOpenDiscountId(isOpen ? null : index)}
              className="w-full flex items-center gap-4 text-left transition-colors rounded-lg"
              style={{
                minHeight: '44px',
                paddingLeft: '80px',
                paddingRight: '30px',
              }}
            >
              {/* Icon */}
              <div className="flex-shrink-0 flex items-center justify-center" style={{ width: '44px', height: '44px', minWidth: '44px', backgroundColor: '#D0D5DD', borderRadius: '8px' }}>
                <img
                  src={DiscountIcon}
                  alt="Discount"
                  style={{ width: '44px', height: '44px' }}
                />
              </div>

              {/* Heading and Subheading */}
              <div className="flex-1 min-w-0 text-left">
                <h3 className="font-semibold text-gray-900 m-0 leading-tight mb-1" style={{ fontSize: '16px' }}>
                  {heading}
                </h3>
                <p className="m-0 leading-tight" style={{ color: '#667085', fontSize: '12px' }}>
                  {subheading}
                </p>
              </div>

              {/* Chevron Icon */}
              <div className="flex-shrink-0">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                >
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </div>
            </button>

            {/* Accordion Content */}
            {isOpen && (
              <div className="rounded-lg" style={{ marginLeft: '70px', paddingLeft: '16px', paddingRight: '16px', paddingTop: '12px', paddingBottom: '12px' }}>
                {/* Bullet Points */}
                <ul className="space-y-2 m-0 p-0 list-none">
                  {bullets.map((bullet, bulletIndex) => (
                    <li key={bulletIndex} className="flex items-start gap-3">
                      <span className="font-semibold flex-shrink-0 mt-0.5" style={{ color: '#667085' }}>•</span>
                      <span className="leading-relaxed" style={{ color: '#667085', fontSize: '12px' }}>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default DiscountInfo;
