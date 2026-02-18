import QuantityControl from './QuantityControl';
import DateRange from './DateRange';
import PropTypes from 'prop-types';
import TicketIcon from '../../assets/icons/mini-basket/ticket.svg';

/**
 * Shared LineItem component for MiniBasket, Order Summary, and Add-ons.
 * 
 * @param {Object} props
 * @param {Object} props.item - The data object. Shape depends on usage but generally needs title, price etc.
 * @param {string} props.variant - 'cart' | 'summary' | 'selectable'
 * @param {string} props.currencyCode - Currency code (e.g. 'USD')
 * @param {string} props.locale - Locale for formatting (e.g. 'en-US')
 * @param {Function} props.onIncrement - for 'cart' variant
 * @param {Function} props.onDecrement - for 'cart' variant ((id) => void) - acts as delete if quantity is 1
 * @param {Function} props.onDelete - for 'cart' variant explicit delete
 * @param {boolean} props.selected - for 'selectable' variant
 * @param {Function} props.onToggle - for 'selectable' variant ((id, checked) => void)
 * @param {boolean} props.isUpdating - whether the item is currently being updated (disables controls)
 */
const LineItem = ({
    item,
    variant = 'cart',
    currencyCode = 'USD',
    locale = 'en-US',
    onIncrement,
    onDecrement,
    onDelete,
    selected = false,
    onToggle,
    isUpdating = false
}) => {
    // Normalizing data from different sources (Cart vs AddOns)
    // Cart items usually have: name, price, quantity, custom fields
    // AddOn items usually have: name, price, description

    // For cart items, subtitle might be date range or pass type. For AddOns, it might be description.

    // Prefer title if available (pre-formatted string), otherwise try name (could be object or string)
    let title = item.title || item.name;
    if (typeof title === 'object' && title !== null) {
        title = title['en-US'] || Object.values(title)[0] || '';
    }
    // For cart items, subtitle might be date range or pass type. For AddOns, it might be description.
    const subtitle = item.subtitle || item.description || (item.passType ? <span className="font-normal text-gray-600">{item.passType}</span> : null);

    // Parsing Add-ons
    let addOnsList = item.addOns || [];

    // Fallback: Parsing Add-ons from Custom Fields (for backward compatibility or other contexts)
    if (addOnsList.length === 0 && item.custom?.fields?.addOns) {
        try {
            const raw = item.custom.fields.addOns;
            addOnsList = typeof raw === 'string' && (raw.startsWith('[') || raw.startsWith('"')) ? JSON.parse(raw) : [raw];
            // Ensure parsed is array
            if (!Array.isArray(addOnsList)) addOnsList = [addOnsList];
        } catch (e) {
            addOnsList = [item.custom.fields.addOns];
        }
    }

    // Price calculation
    // Cart: total price for line item usually computed already (item.totalPrice)
    // AddOn: usually just unit price
    const calculateLineTotal = () => {
        // If we have an explicit total price for the line (e.g. from Cart API), user it directly.
        // DO NOT multiply by quantity again.
        if (item.totalPrice?.centAmount !== undefined) {
            return item.totalPrice.centAmount / 100;
        }

        // Otherwise, calculate from unit price * quantity
        let unit = 0;
        if (item.price?.value?.centAmount !== undefined) unit = item.price.value.centAmount / 100;
        else if (item.price?.centAmount !== undefined) unit = item.price.centAmount / 100;
        else if (typeof item.price === 'number') unit = item.price;

        return unit * (item.quantity || 1);
    };

    const priceValue = calculateLineTotal();

    const formattedPrice = new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: item.currencyCode || item.totalPrice?.currencyCode || currencyCode,
    }).format(priceValue);

    // Render Checkbox for 'selectable' variant
    if (variant === 'selectable') {
        const handleChange = (e) => {
            if (onToggle) onToggle(item.id, e.target.checked);
        };

        return (
            <label className="flex gap-3 py-3 border-b border-gray-200 last:border-b-0 cursor-pointer transition-all duration-150 hover:bg-gray-50">
                <div className="flex-shrink-0 pt-1">
                    <input
                        type="checkbox"
                        checked={selected}
                        onChange={handleChange}
                        className="rounded border-gray-300 text-black focus:ring-0 focus:outline-none accent-black"
                        style={{ width: '16px', height: '16px', borderColor: '#D0D5DD' }}
                    />
                </div>
                <div className="flex-1 flex justify-between items-start">
                    <div className="flex-1">
                        <div className="font-bold text-gray-900 text-sm">{title}</div>
                        {subtitle && <div className="text-xs text-gray-600 mt-0.5">{subtitle}</div>}
                    </div>
                    <div className="font-semibold text-gray-900 text-sm ml-4">{formattedPrice}</div>
                </div>
            </label>
        );
    }

    // Render Cart or Summary variant
    // Both share similar structure: Icon -> Content -> [Controls or Price]

    return (
        <div className="py-3 border-b border-gray-100 last:border-b-0">
            <div className="flex gap-3">
                {/* Icon with circular background */}
                <div className="flex-shrink-0">
                    <div className="w-10 h-10 bg-[#F9FAFB] rounded-full flex items-center justify-center">
                        <img src={TicketIcon} alt="Ticket" className="w-10 h-10" />
                    </div>
                </div>

                {/* Content Column */}
                <div className="flex-1 min-w-0 flex flex-col">
                    {/* Date Range or top label */}
                    {(item.startDate || item.endDate) && (
                        <DateRange
                            startDate={item.startDate}
                            endDate={item.endDate}
                            locale={locale}
                            format="short"
                            className="font-sans font-normal text-[12px] leading-[18px] text-[#667085] mb-0.5 block"
                        />
                    )}

                    <p className="font-semibold text-sm text-gray-900 leading-tight mb-0.5">
                        {title}
                    </p>
                    {subtitle && <div className="text-[11px] text-gray-500 mb-0.5">{subtitle}</div>}

                    {/* Add-ons */}
                    {addOnsList.length > 0 && (
                        <div className="mt-0.5 font-sans font-normal text-[12px] leading-[18px] text-[#667085]">
                            {addOnsList.map((addon, index) => (
                                <div key={index} className="truncate">
                                    + {typeof addon === 'string' ? addon : addon.name}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Controls Row - Nested here for alignment */}
                    <div className="flex justify-between items-center mt-3 w-full">
                        {variant === 'cart' ? (
                            <QuantityControl
                                quantity={item.quantity}
                                onIncrease={() => onIncrement && onIncrement(item.id)}
                                onDecrease={() => onDecrement && onDecrement(item.id)}
                                disabled={isUpdating}
                            />
                        ) : (
                            <div className="text-xs text-gray-500">Qty: {item.quantity}</div>
                        )}

                        <span className="font-bold text-sm text-gray-900">
                            {formattedPrice}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};

LineItem.propTypes = {
    item: PropTypes.object.isRequired,
    variant: PropTypes.oneOf(['cart', 'summary', 'selectable']),
    currencyCode: PropTypes.string,
    locale: PropTypes.string,
    onIncrement: PropTypes.func,
    onDecrement: PropTypes.func,
    onDelete: PropTypes.func,
    selected: PropTypes.bool,
    onToggle: PropTypes.func,
    isUpdating: PropTypes.bool
};

export default LineItem;
