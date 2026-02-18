import { useMemo } from 'react';
import LineItem from '../shared/LineItem';
import Button from '../shared/Button';
import CartIcon from '../../assets/icons/pass-types/cart.svg';
import ThunderIcon from '../../assets/icons/pass/thunder.svg';

const PassTypes = ({
  // Raw Data Props (Component handles transformation)
  rawOptions = [], // eventSessions attribute value
  rawAddOns = [],  // addOnsProducts array (full product objects)

  // Pre-processed Props (Legacy/Direct usage)
  options: providedOptions = [],
  addOns: providedAddOns = [],

  activeCurrency = 'USD', // Defaults to 'USD'

  // Multi-option mode (checkbox vs radio)
  isMultiOption = false,

  // Selection State - now array-based
  selectedOptions = [], // Array of selected option IDs
  onOptionChange,

  selectedAddOns = {}, // { id: boolean }
  onSelectionChange,

  // Actions
  onAddToBasket,
  buttonText = "Add to basket",
  disabled = false,
  quantity,
  onQuantityChange,
  minimal = false,
  className = '',
  formName,

  // Pass Details (for mobile view)
  passName = '',
  passPrice = '',
  passOriginalPrice = '',
  passDateRange = '',

  // Button disable state (independent from form disable)
  buttonDisabled = false,

  // Show Pass configuration text in modal
  showPassConfigurationText = false,

  // Hide pass details and quantity selector (for configure add-on modal)
  hidePassDetails = false,

  // Toggle visibility of options and add-ons sections
  showOptions = true,
  showAddOns = true,
}) => {
  // Transform Options (Event Sessions)
  const options = useMemo(() => {
    // Priority to provided (legacy/direct) options
    if (providedOptions && providedOptions.length > 0) return providedOptions;

    if (!rawOptions || !Array.isArray(rawOptions)) return [];

    return rawOptions.map((sessionGroup, index) => {
      // sessionGroup is an array of attributes
      const nameAttr = sessionGroup.find(a => a.name === 'option-name');
      const dateAttr = sessionGroup.find(a => a.name === 'option-date');

      // Format Date: 2026-09-29 -> 29 September (Tuesday)
      let dateStr = dateAttr?.value || '';
      try {
        if (dateStr) {
          const dateObj = new Date(dateStr);
          const day = dateObj.getDate();
          const month = dateObj.toLocaleString('default', { month: 'long' });
          const dayName = dateObj.toLocaleString('default', { weekday: 'long' });
          dateStr = `${day} ${month} (${dayName})`;
        }
      } catch (e) { }

      return {
        id: `session-${index}`, // Match the ID generation logic
        name: nameAttr?.value || `Session ${index + 1}`,
        description: dateStr,
        value: sessionGroup // Keep raw data if needed
      };
    });
  }, [rawOptions, providedOptions]);


  // Transform Add-ons (Products)
  const addOns = useMemo(() => {
    // Priority to provided (legacy/direct) add-ons
    if (providedAddOns && providedAddOns.length > 0) return providedAddOns;

    if (!rawAddOns || !Array.isArray(rawAddOns)) return [];

    return rawAddOns.map((p) => {
      // Use current or staged data
      const data = p?.masterData?.current || p?.masterData?.staged || {};

      const name = data.name?.['en-US'] || p?.key || 'Add-on';
      const mv = data.masterVariant;

      // Helper to find price for currency
      const getPrice = (variant, curr) => {
        if (!variant) return 0;
        const prices = variant.prices || [];
        const exactMatch = prices.find(p => p.value.currencyCode === curr);
        if (exactMatch) return exactMatch.value.centAmount;
        if (variant.price && variant.price.value) return variant.price.value.centAmount;
        if (prices.length > 0) return prices[0].value.centAmount;
        return 0;
      };

      const priceCent = getPrice(mv, activeCurrency);

      // Get description (Date/Schedule)
      const attributes = mv.attributes || [];

      // Strategy: Find any attribute that looks like a start date, prioritizing 'session-date'
      let dateAttr = attributes.find(a =>
        ['session-date', 'sessionDate', 'startDate', 'date'].includes(a.name)
      );

      const timeAttr = attributes.find(a =>
        ['session-time', 'sessionTime', 'time', 'start-time', 'startTime'].includes(a.name)
      );

      const endTimeAttr = attributes.find(a =>
        ['session-end-time', 'sessionEndTime', 'end-time', 'endTime'].includes(a.name)
      );

      let startValue = dateAttr?.value;
      let timeValue = timeAttr?.value;
      let endTimeValue = endTimeAttr?.value;

      let description = '';

      if (startValue) {
        try {
          const startDate = new Date(startValue);
          if (isNaN(startDate.getTime())) throw new Error("Invalid Date");

          // Format: 02 Dec, 2026 (Tues)
          const weekday = startDate.toLocaleString('default', { weekday: 'short' });
          const month = startDate.toLocaleString('default', { month: 'short' });
          const day = String(startDate.getDate()).padStart(2, '0');
          const year = startDate.getFullYear();

          let datePart = `${day} ${month}, ${year} (${weekday})`;
          let timePart = '';

          if (timeValue) {
            // timeValue might be "09:00:00.000" or just "09:00"
            const [hours, minutes] = timeValue.split(':');
            const timeDate = new Date();
            timeDate.setHours(parseInt(hours), parseInt(minutes));
            const startTime = timeDate.toLocaleString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase().replace(' ', '');

            // Check for end time
            if (endTimeValue) {
              const [endHours, endMinutes] = endTimeValue.split(':');
              const endTimeDate = new Date();
              endTimeDate.setHours(parseInt(endHours), parseInt(endMinutes));
              const endTime = endTimeDate.toLocaleString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase().replace(' ', '');
              timePart = `${startTime} - ${endTime}`;
            } else {
              timePart = startTime;
            }
          }

          description = timePart ? `${datePart} from ${timePart}` : datePart;

        } catch (e) {
          console.error("Error parsing date for addon", e);
        }
      }


      if (!description) {
        description = data.description?.['en-US'] || '';
      }

      return {
        id: p.id,
        key: p.key, // Ensure key is passed through
        name: name,
        price: { value: { centAmount: priceCent, currencyCode: activeCurrency } }, // Structure expected by LineItem
        currencyCode: activeCurrency,
        description: description,
        masterVariantId: mv?.id
      };
    });
  }, [rawAddOns, activeCurrency, providedAddOns]);

  const handleCheckboxChange = (addOnId, isChecked) => {
    if (onSelectionChange && !disabled) {
      onSelectionChange(addOnId, isChecked);
    }
  };

  // Handle option selection - works for both radio and checkbox modes
  const handleOptionChange = (optionId) => {
    if (onOptionChange && !disabled) {
      const option = options.find(o => o.id === optionId);
      // Prefer Name for storage to ensure readable cart display, fallback to ID
      const valToAdd = option?.name || optionId;

      if (isMultiOption) {
        // Checkbox mode: toggle the option in the array
        const currentSelected = Array.isArray(selectedOptions) ? selectedOptions : [];
        // Check match by ID or Name
        const isSelected = currentSelected.includes(optionId) || (option?.name && currentSelected.includes(option.name));

        if (isSelected) {
          // Remove from selection (remove both ID and Name to be safe)
          onOptionChange(currentSelected.filter(id => id !== optionId && id !== option?.name));
        } else {
          // Add to selection
          onOptionChange([...currentSelected, valToAdd]);
        }
      } else {
        // Radio mode: single selection (wrap in array)
        onOptionChange([valToAdd]);
      }
    }
  };

  // Helper to check if an option is selected
  const isOptionSelected = (optionId, optionName) => {
    const selected = Array.isArray(selectedOptions) ? selectedOptions : [];
    return selected.includes(optionId) || selected.includes(optionName);
  };

  const handleAddToBasket = () => {
    if (onAddToBasket && !disabled) {
      // Pass both selected options (array) and selected add-ons (using the PROCESSED lists)
      const selectedAddOnItems = addOns.filter(addOn => selectedAddOns[addOn.id]);
      const selected = Array.isArray(selectedOptions) ? selectedOptions : [];
      const selectedOptionItems = options.filter(opt =>
        selected.includes(opt.id) || selected.includes(opt.name)
      );

      onAddToBasket({
        addOns: selectedAddOnItems,
        options: selectedOptionItems // Now returns array of selected options
      });
    }
  };

  const hasOptions = options && options.length > 0;
  const hasAddOns = addOns && addOns.length > 0;

  // Determine Headers
  let optionsHeader = "Options";
  let addOnsHeader = "Add ons";

  if (hasAddOns && hasOptions) {
    addOnsHeader = "Add ons";
  }

  // Empty state when no pass is selected (show this when quantity is undefined and no addOns)
  const showEmptyState = quantity === undefined && (!addOns || addOns.length === 0);

  if (showEmptyState) {
    return (
      <div
        className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm font-noto flex flex-col justify-center items-center ml-auto"
        style={{
          width: '440px',
          height: '240px',
          padding: '32px',
          borderWidth: '1px',
          borderRadius: '8px',
          boxSizing: 'border-box'
        }}
      >
        {/* Cart Icon */}
        <div className="flex justify-center mb-6">
          <img src={CartIcon} alt="Cart" />
        </div>

        {/* Empty State Message */}
        <p className="text-center mb-6 leading-relaxed font-noto" style={{
          fontSize: '14px',
          color: '#030407',
          width: '376px',
          height: '48px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: '500',
          lineHeight: '24px',
          marginBottom: '20px'
        }}>
          Choose your pass to see available options and personalise your selection.
        </p>

        {/* Disabled Add to Basket Button */}
        <button
          onClick={() => { }}
          disabled={true}
          className="font-noto"
          style={{
            width: '376px',
            height: '40px',
            borderRadius: '6px',
            padding: '0px 16px',
            gap: '6px',
            backgroundColor: '#EAECF0',
            border: 'none',
            color: '#030407',
            fontSize: '13px',
            fontWeight: '650',
            lineHeight: '14px',
            letterSpacing: '0px',
            cursor: 'not-allowed',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: '0.4'
          }}
        >
          Add to basket
        </button>
      </div>
    );
  }

  return (
    <div className={`${!minimal ? 'bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm ml-auto' : 'bg-white rounded-lg overflow-hidden'} ${className}`} style={{
      width: minimal ? '100%' : '440px',
      height: 'auto',
      padding: minimal ? '16px 16px 0px 16px' : '32px',
      boxSizing: 'border-box',
      borderRadius: '8px',
      borderWidth: minimal ? '0px' : '1px',
      opacity: 1,
      gap: minimal ? '24px' : 'inherit'
    }}>

      {/* Pass Details - Only for mobile/minimal view, hidden when hidePassDetails is true */}
      {minimal && !hidePassDetails && (
        <div className="mb-6">
          {/* Price with Thunder Icon */}
          <div className="flex items-center gap-2" style={{ marginBottom: '16px' }}>
            {/* Thunder/Lightning Icon */}
            <img src={ThunderIcon} alt="" width="20" height="20" />
            <span style={{ fontSize: '18px', fontWeight: '600', color: '#030407' }}>{passPrice}</span>
            {passOriginalPrice && <span className="text-sm text-gray-400 line-through">{passOriginalPrice}</span>}
          </div>

          {/* Pass Name - Black text, no underline */}
          {passName && <h3 className="mb-1" style={{ fontSize: '22px', fontWeight: '600', color: '#030407' }}>{passName}</h3>}

          {/* Date Range */}
          {passDateRange && <p className="text-sm text-gray-500" style={{ marginBottom: '16px' }}>{passDateRange}</p>}

          {/* Quantity Selector - Only for minimal view */}
          {quantity !== undefined && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-bold" style={{ fontSize: '18px', color: '#030407' }}>Total passes</span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => onQuantityChange && onQuantityChange(Math.max(1, quantity - 1))}
                    disabled={disabled}
                    className="w-6 h-6 text-sm rounded-full text-white flex items-center justify-center hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-bold"
                    style={{ backgroundColor: '#030407' }}
                  >
                    −
                  </button>

                  <div className="w-8 h-8 text-base bg-white border border-gray-200 rounded flex items-center justify-center font-semibold text-blue-900 shadow-sm">
                    {quantity}
                  </div>

                  <button
                    onClick={() => onQuantityChange && onQuantityChange(quantity + 1)}
                    disabled={disabled}
                    className="w-6 h-6 text-sm rounded-full text-white flex items-center justify-center hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-bold"
                    style={{ backgroundColor: '#030407' }}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Configuration Header - Show for desktop view OR when showPassConfigurationText is true (modal), AND at least one toggle is enabled */}
      {(!minimal || showPassConfigurationText) && (showOptions || showAddOns) && <h2 className="text-gray-500 mb-4 tracking-wider" style={{ fontSize: '17px', fontWeight: '700', width: minimal ? '100%' : '376px', height: '20px' }}>Pass configuration</h2>}

      {/* Options Section (Radio or Checkbox based on isMultiOption) */}
      {showOptions && hasOptions && (
        <div className={minimal ? 'mb-4' : 'mb-6'}>
          <h3 className={`${minimal ? 'text-sm font-bold mb-2' : 'text-xl font-bold mb-4'} text-gray-900`}>{optionsHeader}</h3>
          <div className="flex flex-col gap-4">
            {options.map((option) => {
              const selected = isOptionSelected(option.id, option.name);

              return (
                <label
                  key={option.id}
                  className="flex items-start gap-3 cursor-pointer group"
                >
                  <div className="relative flex items-center mt-1">
                    {isMultiOption ? (
                      /* Checkbox for multi-option mode - matches add-ons styling */
                      <input
                        type="checkbox"
                        name={formName || "product-option"}
                        checked={selected}
                        onChange={() => handleOptionChange(option.id)}
                        disabled={disabled}
                        className="rounded border-gray-300 text-black focus:ring-0 focus:outline-none accent-black"
                        style={{ width: '16px', height: '16px', borderColor: '#D0D5DD' }}
                      />
                    ) : (
                      /* Radio button for single-option mode */
                      <>
                        <input
                          type="radio"
                          name={formName || "product-option"}
                          className="peer sr-only"
                          checked={selected}
                          onChange={() => handleOptionChange(option.id)}
                          disabled={disabled}
                        />

                        {/* Outer ring - 16x16px */}
                        <div
                          className="rounded-full transition-all peer-checked:bg-black"
                          style={{
                            width: '16px',
                            height: '16px',
                            borderRadius: '9999px',
                            border: selected ? '2px solid black' : '2px solid #D0D5DD',
                            backgroundColor: selected ? 'black' : 'white',
                            opacity: 1,
                            position: 'relative',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          {/* Inner white circle - 6x6px - Only visible when checked */}
                          {selected && (
                            <div
                              className="rounded-full"
                              style={{
                                width: '6px',
                                height: '6px',
                                borderRadius: '9999px',
                                backgroundColor: '#FFFFFF',
                                opacity: 1
                              }}
                            ></div>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex-1">
                    <div className={`font-bold text-gray-900 ${minimal ? 'text-xs' : 'text-sm'}`}>{option.name}</div>
                    {option.description && (
                      <div className="text-gray-500 text-xs mt-0.5">{option.description}</div>
                    )}
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Add-ons Section (Checkbox) */}
      {showAddOns && hasAddOns && (
        <div className={minimal ? 'mb-4' : 'mb-6'}>
          <h3 className={`${minimal ? 'text-sm font-bold mb-2' : 'text-xl font-bold mb-4'} text-gray-900`}>{addOnsHeader}</h3>
          <div className="flex flex-col gap-0">
            {addOns.map((addOn) => (
              <LineItem
                key={addOn.id}
                item={addOn}
                variant="selectable"
                selected={!!selectedAddOns[addOn.id]}
                onToggle={handleCheckboxChange}
                currencyCode={addOn.currencyCode}
                compact={minimal}
              />
            ))}
          </div>
        </div>
      )}

      {/* Add to Basket Button */}
      <div className={minimal ? 'mt-2' : 'mt-4'}>
        <Button
          onClick={handleAddToBasket}
          disabled={buttonDisabled}
          className={`w-full ${buttonDisabled ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-black text-white hover:bg-gray-800'} ${minimal ? 'text-sm' : ''} rounded-lg font-bold transition-colors`}
          style={{ height: '40px' }}
        >
          {buttonText}
        </Button>
      </div>
    </div>
  );
};

export default PassTypes;