import TrashIconSvg from '../../assets/icons/mini-basket/trash.svg';
import PlusIconSvg from '../../assets/icons/mini-basket/Plus.svg';
import MinusIconSvg from '../../assets/icons/mini-basket/minus.svg';

/**
 * QuantityControl Component
 * Provides increment/decrement buttons for cart items
 * 
 * @param {Object} props
 * @param {number} props.quantity - Current quantity
 * @param {Function} props.onIncrease - Callback for increment
 * @param {Function} props.onDecrease - Callback for decrement
 * @param {boolean} props.disabled - Disables all buttons when true (prevents race conditions)
 * @param {string} props.className - Additional CSS classes
 */
const QuantityControl = ({ quantity, onIncrease, onDecrease, disabled = false, className = "" }) => {
    return (
        <div className={`flex items-center gap-[2px] ${className}`}>
            <button
                onClick={(e) => { e.stopPropagation(); if (!disabled) onDecrease(); }}
                disabled={disabled}
                className={`w-[28px] h-[28px] p-[3px] flex items-center justify-center border border-[#EAECF0] rounded-[6px] text-[#182230] transition-colors font-medium
                    ${disabled ? 'opacity-50 cursor-not-allowed bg-gray-100' : 'hover:bg-gray-50 cursor-pointer'}`}
                aria-label={quantity <= 1 ? "Remove item" : "Decrease quantity"}
            >
                <div className="w-full h-full px-[2px] py-[1px] flex items-center justify-center">
                    {quantity <= 1 ? (
                        <img src={TrashIconSvg} alt="Remove" className="w-[11px] h-[12px] object-contain" />
                    ) : (
                        <img src={MinusIconSvg} alt="Decrease" className="w-[9px] h-auto object-contain" />
                    )}
                </div>
            </button>
            <div className={`w-[40px] h-[28px] px-[3px] py-[1px] flex items-center justify-center border border-[#EAECF0] rounded-[6px] font-sans text-[14px] font-normal leading-[24px] text-[#182230]
                ${disabled ? 'bg-gray-100' : 'bg-white'}`}>
                {quantity}
            </div>
            <button
                onClick={(e) => { e.stopPropagation(); if (!disabled) onIncrease(); }}
                disabled={disabled}
                className={`w-[28px] h-[28px] p-[3px] flex items-center justify-center border border-[#EAECF0] rounded-[6px] text-[#182230] transition-colors font-medium
                    ${disabled ? 'opacity-50 cursor-not-allowed bg-gray-100' : 'hover:bg-gray-50 cursor-pointer'}`}
                aria-label="Increase quantity"
            >
                <div className="w-full h-full px-[2px] py-[1px] flex items-center justify-center">
                    <img src={PlusIconSvg} alt="Add" className="w-[9px] h-[9px] object-contain" />
                </div>
            </button>
        </div>
    );
};

export default QuantityControl;
