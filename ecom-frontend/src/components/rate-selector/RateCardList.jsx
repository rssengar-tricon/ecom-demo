
import RateCard from "./RateCard";
import CustomDropdown from "./CustomDropdown";

const RateCardList = ({ rates, selectedRateId, onRateSelect }) => {
  const dropdownOptions = rates.map((rate) => ({
    value: rate.id,
    label: rate.title,
  }));

  return (
    <>
      {/* MOBILE — Only dropdown and label, no heading */}
      <div className="md:hidden w-full max-w-[335px] mx-auto mt-4 mb-0 border-none">
        <label className="block mb-2 text-[14px] font-medium text-[#667085]">
          Delegate type:
        </label>
        <CustomDropdown
          options={dropdownOptions}
          value={selectedRateId}
          onChange={onRateSelect}
          placeholder="Select delegate type"
        />
      </div>

      {/* DESKTOP — Rate cards, responsive grid */}
      <div className="hidden md:block w-full mb-4">
        <div
          className="grid gap-6 w-full"
          style={{
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            alignItems: 'stretch',
          }}
        >
          {rates.map((rate) => (
            <RateCard
              key={rate.id}
              rate={rate}
              isSelected={selectedRateId === rate.id}
              onSelect={() => onRateSelect(rate.id)}
            />
          ))}
        </div>
      </div>
    </>
  );
};

export default RateCardList;
