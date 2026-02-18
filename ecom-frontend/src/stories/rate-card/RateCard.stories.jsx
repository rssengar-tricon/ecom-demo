import React from "react";
import RateCard from "../../components/rate-selector/RateCard";
import CustomDropdown from "../../components/rate-selector/CustomDropdown";

/* ------------------------------------
   MOCK DATA
------------------------------------ */

const rates3 = [
  {
    id: "1",
    title: "Standard Rate",
    descriptionIntro: "",
    description:
      "For all individuals and organisations. Standard pricing applies.",
  },
  {
    id: "2",
    title: "Large Fund Rate",
    descriptionIntro: "The recipient of this pass must be a:",
    description:
      "General Partner or Investment Firm with greater than $200mn assets under management.",
  },
  {
    id: "3",
    title: "Emerging Fund Rate",
    descriptionIntro: "The recipient of this pass must be a:",
    description:
      "General Partner or Investment Firm with less than $200mn assets under management.",
  },
];

const rates1 = [rates3[0]];
const rates2 = rates3.slice(0, 2);
const rates4 = [
  ...rates3,
  {
    id: "4",
    title: "VIP Rate",
    descriptionIntro: "",
    description: "Invitation only pricing tier.",
  },
];

/* ------------------------------------
   STORY CONFIG
------------------------------------ */

export default {
  title: "RateCard/Rate Selector",
  component: RateCard,
};

/* ------------------------------------
   DESKTOP TEMPLATE
------------------------------------ */

const DesktopTemplate = ({ rates, defaultSelected }) => {
  const [selectedRateId, setSelectedRateId] = React.useState(defaultSelected);

  return (
    <div style={{ background: "#fff", padding: 32 }}>
      <h2
        style={{
          fontSize: 24,
          fontWeight: 600,
          color: "#1D2939",
          marginBottom: 24,
        }}
      >
        Delegate rate options
      </h2>

      <div style={{ display: "flex", gap: 32 }}>
        {rates.map((rate) => (
          <div key={rate.id} style={{ width: 380 }}>
            <RateCard
              rate={rate}
              isSelected={selectedRateId === rate.id}
              onSelect={() => setSelectedRateId(rate.id)}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

/* ------------------------------------
   MOBILE TEMPLATE
------------------------------------ */

const MobileTemplate = ({ rates, defaultSelected }) => {
  const [selectedRateId, setSelectedRateId] = React.useState(defaultSelected);

  const dropdownOptions = rates.map((rate) => ({
    value: rate.id,
    label: rate.title,
  }));

  return (
    <div
      style={{
        maxWidth: 335,
        margin: "0 auto",
        background: "#fff",
        padding: 16,
      }}
    >
      <label
        style={{
          display: "block",
          marginBottom: 8,
          fontWeight: 500,
          fontSize: 14,
          color: "#667085",
        }}
      >
        Delegate type:
      </label>

      {/* Dropdown ONLY */}
      <CustomDropdown
        options={dropdownOptions}
        value={selectedRateId}
        onChange={setSelectedRateId}
        placeholder="Select delegate type"
      />
    </div>
  );
};

/* ------------------------------------
   DESKTOP STORIES
------------------------------------ */

export const Desktop_Default = () => (
  <DesktopTemplate rates={rates3} defaultSelected="1" />
);

export const Desktop_LargeFundSelected = () => (
  <DesktopTemplate rates={rates3} defaultSelected="2" />
);

export const Desktop_EmergingFundSelected = () => (
  <DesktopTemplate rates={rates3} defaultSelected="3" />
);

export const Desktop_SingleRate = () => (
  <DesktopTemplate rates={rates1} defaultSelected="1" />
);

export const Desktop_TwoRates = () => (
  <DesktopTemplate rates={rates2} defaultSelected="1" />
);

export const Desktop_FourRates = () => (
  <DesktopTemplate rates={rates4} defaultSelected="1" />
);

/* ------------------------------------
   MOBILE STORIES
------------------------------------ */

export const Mobile_Default = () => (
  <MobileTemplate rates={rates3} defaultSelected="1" />
);

export const Mobile_LargeFundSelected = () => (
  <MobileTemplate rates={rates3} defaultSelected="2" />
);

export const Mobile_EmergingFundSelected = () => (
  <MobileTemplate rates={rates3} defaultSelected="3" />
);

export const Mobile_SingleRate = () => (
  <MobileTemplate rates={rates1} defaultSelected="1" />
);

export const Mobile_TwoRates = () => (
  <MobileTemplate rates={rates2} defaultSelected="1" />
);

export const Mobile_FourRates = () => (
  <MobileTemplate rates={rates4} defaultSelected="1" />
);
