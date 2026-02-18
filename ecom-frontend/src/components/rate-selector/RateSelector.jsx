import { useState } from 'react';
import RateCardList from './RateCardList';
import DiscountCodeInput from './DiscountCodeInput';
import DisclaimerText from './DisclaimerText';

const RateSelector = ({ 
  rates, 
  onRateSelect,
  onDiscountApply 
}) => {
  // Set default selected rate (first rate with isDefault=true, or first rate)
  const defaultRate = rates.find(r => r.isDefault) || rates[0];
  const [selectedRateId, setSelectedRateId] = useState(defaultRate?.id || null);
  const [discountCode, setDiscountCode] = useState('');

  const handleRateSelect = (rateId) => {
    setSelectedRateId(rateId);
    if (onRateSelect) {
      onRateSelect(rateId);
    }
  };

  const handleDiscountApply = () => {
    if (onDiscountApply && discountCode.trim()) {
      onDiscountApply(discountCode);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4">
      {/* Discount Code Input - Top Right */}
      <div className="flex justify-end mb-6">
        <DiscountCodeInput
          value={discountCode}
          onChange={setDiscountCode}
          onApply={handleDiscountApply}
        />
      </div>

      {/* Shared container for heading and cards */}
      <div className="w-[1136px] h-[228px] pb-6 flex flex-col gap-4 mx-auto">
        <div
          className="font-sans font-semibold text-[16px] leading-[24px] tracking-[0px] align-middle bg-neutral-950 text-white w-[170px] h-[24px] flex items-center rounded pl-2"
          style={{ background: 'var(--Neutral_grey-950, #030407)' }}
        >
          Delegate rate options
        </div>
        <div className="w-[1136px] h-[156px] grid grid-cols-3 gap-x-6 border-2 border-purple-400 rounded-md">
          <RateCardList
            rates={rates}
            selectedRateId={selectedRateId}
            onRateSelect={handleRateSelect}
          />
        </div>
      </div>

      {/* Disclaimer */}
      <DisclaimerText />
    </div>
  );
};

export default RateSelector;
