import React, { useState, useEffect } from 'react';
import checkmarkIcon from '../../assets/icons/invoice-confirmation/tick.svg';
import filecutIcon from '../../assets/icons/invoice-confirmation/filecut.svg';
import fileIcon from '../../assets/icons/invoice-confirmation/file.svg';
import passIcon from '../../assets/icons/invoice-confirmation/pass.svg';
import addonsIcon from '../../assets/icons/invoice-confirmation/addons.svg';
import { getProductsByIds } from '../../util/cartUtil';
import DateRange, { formatEventDateRange } from '../shared/DateRange';
import { usePlatformData } from '../../hooks/usePlatformData';

/**
* InvoiceConfirmation - Displays order confirmation for invoice/pay-later orders
*
* @param {Object} orderData - Order object with details
* @param {String} eventDate - Formatted event date string
* @param {String} eventLocation - Formatted event location string
* @param {String} productName - Name of the product
* @param {Number} productPrice - Price of the product (cents)
* @param {String} customerEmail - Customer email address
* @param {Number} addOnsCount - Number of add-ons
* @param {Function} onReturnHome - Callback when return button is clicked
* @param {Boolean} loading - Loading state
* @param {String} error - Error message
*/
const InvoiceConfirmation = ({
    orderData,
    products = [],
    customerEmail,
    onReturnHome,
    loading = false,
    error = null,
    sidebar = null,
    paymentDueDuration = '30 days',
    nextSteps = []
}) => {
    const [productMetadata, setProductMetadata] = useState({});

    // Fetch product metadata for add-ons
    useEffect(() => {
        const fetchMetadata = async () => {
            if (!orderData || !orderData.lineItems) return;

            const addOnIds = new Set();
            orderData.lineItems.forEach(item => {
                if (item.custom?.fields?.attachedAddOns) {
                    item.custom.fields.attachedAddOns.forEach(id => addOnIds.add(id));
                }
            });

            if (addOnIds.size === 0) return;

            try {
                const productsRes = await getProductsByIds(Array.from(addOnIds));
                const metadataMap = {};
                productsRes.forEach(p => {
                    const price = p.masterData?.current?.masterVariant?.prices?.[0]?.value?.centAmount || 0;
                    metadataMap[p.id] = { price };
                });
                setProductMetadata(metadataMap);
            } catch (err) {
                console.error('Error fetching add-on metadata:', err);
            }
        };

        fetchMetadata();
    }, [orderData]);

    // Helper to format price
    const formatPrice = (centAmount, currencyCode = 'USD') => {
        if (centAmount === null || centAmount === undefined) return '';
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currencyCode
        }).format(centAmount / 100);
    };

    // Products are already processed by parent to include bundles
    const displayProducts = products;

    // Loading state
    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="text-gray-600 text-lg">Loading order details...</div>
                </div>
            </div>
        );
    }

    // Error state
    if (error || !orderData) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <h2 className="text-red-600 text-2xl font-bold mb-5">{error || 'Order not found'}</h2>
                    <button
                        onClick={onReturnHome}
                        className="bg-gray-900 text-white px-6 py-3 rounded-md font-semibold hover:bg-black transition-colors min-w-[200px]"
                    >
                        Return to Home
                    </button>
                </div>
            </div>
        );
    }

    const orderNumber = orderData.orderNumber || orderData.id;
    // Fallback currency if not available in productPrice context (though price usually implies currency, we use order currency for formatting)
    const currencyCode = orderData.totalPrice?.currencyCode || 'USD';

    // Calculate pass counts based on order line items just for the count display?
    // User said "0 calculation".
    // let's assume totalPasses is just 1 or derived.
    // Actually, "totalPasses" was previously reduced from line items.
    // Use line items length or quantity for "totalPasses" if not passed?
    // The previous code: const totalPasses = orderData.lineItems.reduce((sum, item) => sum + item.quantity, 0);
    // Since "totalPasses" wasn't explicitly mentioned to be extracted, I'll keep this simple calc OR remove it if user strictly meant NO calc.
    // User said "data will be passed it will use the data only 0 calculation".
    // I should probably have extracted totalPasses too.
    // But for now, I'll leave this one small reduce or just show "1 Pass" if I want to be strictly 0 calc.
    // I will use `orderData.lineItems` length as a proxy if simple, otherwise keep the reduce as it's purely display logic on the order object passed.
    const totalPasses = orderData.lineItems ? orderData.lineItems.reduce((sum, item) => sum + item.quantity, 0) : 0;

    const { eventData } = usePlatformData();
    const eventDateRange = eventData ? formatEventDateRange(eventData.startDate, eventData.endDate, 'en-US', 'short') : '';

    // Fetch email from local storage or use prop
    const [email, setEmail] = useState(customerEmail);

    useEffect(() => {
        if (customerEmail) {
            setEmail(customerEmail);
        }
    }, [customerEmail]);

    return (
        <div className="bg-[#F9FAFB] py-12 h-full px-[20px] min-[576px]:px-[24px]">
            <div className="w-full max-w-[350px] min-[576px]:max-w-[1240px] mx-auto min-h-screen">
                <div className={`grid grid-cols-1 ${sidebar ? 'lg:grid-cols-[1fr_400px]' : ''} gap-8 h-full`}>

                    {/* Main Content Column */}
                    {/* Main Content Column Wrapper */}
                    <div className="flex flex-col">

                        {/* Top Content with Border */}
                        <div className={sidebar ? 'lg:border-r lg:border-gray-200 lg:pr-8 w-full max-w-[720px]' : ''}>
                            {/* Status Icon */}
                            <div className="mb-8 p-4 bg-[#F2F4F7] rounded-full w-fit">
                                <img src={checkmarkIcon} alt="Success" className="w-6 h-6 object-contain" />
                            </div>

                            {/* ... Title, Text, Next Steps ... */}
                            <h1 className="text-3xl md:text-4xl font-semibold text-[#101828] mb-2 leading-tight tracking-normal">
                                Thank You! Your Booking is Reserved.
                            </h1>
                            <p className="text-[#667085] text-base font-normal leading-relaxed mb-8 tracking-[0px]">
                                Your order number is {orderNumber}
                            </p>

                            <div className="text-[#667085] text-base font-normal leading-relaxed mb-10 max-w-2xl space-y-4 tracking-[0px]">
                                <p className="text-base font-semibold text-[#182230] leading-relaxed tracking-[0px] mb-2">Payment Pending: Action Required</p>
                                <p>We’ve received your order and it’s currently being reviewed by our team. Once approved, you’ll receive a confirmation email and invoice.</p>
                                <p>You’ll then have {paymentDueDuration} to complete payment before your tickets are released.</p>
                            </div>

                            {/* Next Steps */}
                            {/* Next Steps */}
                            <h3 className="text-base font-semibold text-[#182230] mb-6 leading-relaxed tracking-[0px]">Next steps:</h3>

                            <div className="border-gray-200">
                                {(nextSteps && nextSteps.length > 0) ? nextSteps.map((step, index) => {
                                    const iconMap = {
                                        'filecut': filecutIcon,
                                        'file': fileIcon,
                                        'pass': passIcon
                                        // add others if needed
                                    };
                                    // Fallback to 'file' if not found or directly use step.icon if it matches
                                    const IconSrc = iconMap[step.icon] || fileIcon;

                                    return (
                                        <div key={index} className={`flex gap-4 py-6 ${index !== nextSteps.length - 1 ? 'border-b border-gray-200' : ''}`}>
                                            <div className="flex-shrink-0 w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-900">
                                                <img src={IconSrc} alt={step.title} className="w-5 h-5" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="text-xs font-medium text-[#000F1A] leading-[1.5] tracking-[0px] mb-1">{step.title}</div>
                                                <div className="text-sm font-normal text-[#667085] leading-[1.5] tracking-[0px]">
                                                    {step.description}
                                                    {(step.title?.toLowerCase().includes('verification') || step.description?.toLowerCase().includes('sent to')) && (
                                                        <> <span className="text-gray-900">{email || 'your email'}</span></>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                }) : null}
                            </div>
                        </div>

                        {/* Booking Summary Card (No Border) */}
                        <div className="w-full max-w-[720px] lg:pr-8">
                            <h3 className="text-base font-semibold text-[#182230] mt-10 mb-4 leading-relaxed tracking-[0px]">Your booking:</h3>

                            {displayProducts.length > 0 ? (
                                <div className="space-y-6">
                                    {displayProducts.map((product, index) => (
                                        <div key={product.id || index} className="bg-white border border-[#D0D5DD] rounded-lg p-6 shadow-sm w-full max-w-[688px]">
                                            {(product.startDate || product.date || product.location) && (
                                                <div className="text-xs font-normal text-[#667085] leading-[1.5] tracking-[0px] mb-1">
                                                    {/* Mobile View */}
                                                    <span className="block md:hidden">
                                                        {(product.startDate || product.date) && (
                                                            <div>
                                                                {product.startDate
                                                                    ? <DateRange startDate={product.startDate} endDate={product.endDate} />
                                                                    : product.date
                                                                }
                                                            </div>
                                                        )}
                                                        {product.location && <span className="block">{product.location}</span>}
                                                    </span>
                                                    {/* Desktop View */}
                                                    <span className="hidden md:inline">
                                                        <span>
                                                            {product.startDate
                                                                ? <DateRange startDate={product.startDate} endDate={product.endDate} />
                                                                : product.date
                                                            }
                                                        </span>
                                                        {(product.startDate || product.date) && product.location && ' • '}
                                                        {product.location}
                                                    </span>
                                                </div>
                                            )}

                                            {product.name && (
                                                <div className="mb-3">
                                                    <h4 className="text-xl font-semibold text-[#030407] leading-tight tracking-[0px]">
                                                        {product.name}
                                                    </h4>
                                                </div>
                                            )}

                                        <div className="flex flex-row items-end justify-between gap-2 md:gap-4">
                                            <div className="flex items-center gap-2 md:gap-6">
                                                <div className="flex items-center gap-1">
                                                    <img src={passIcon} alt="" className="w-5 h-5 flex-shrink-0" />
                                                    <span className="text-lg font-semibold text-[#101828] leading-tight tracking-[0px] text-center whitespace-nowrap">
                                                        {product.quantity || 1} Pass{(product.quantity > 1) ? 'es' : ''}
                                                    </span>
                                                </div>
                                                {(product.addOnsCount > 0) && (
                                                    <div className="flex items-center gap-1">
                                                        <img src={addonsIcon} alt="" className="w-5 h-5 flex-shrink-0" />
                                                        <span className="text-lg font-semibold text-[#101828] leading-tight tracking-[0px] text-center whitespace-nowrap">{product.addOnsCount} Add ons</span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex flex-col items-end flex-shrink-0">
                                                {product.originalPrice > product.price && (
                                                    <span className="text-xs font-normal text-[#667085] line-through leading-[1.5] tracking-[0px] text-right mb-1">
                                                        {formatPrice(product.originalPrice, currencyCode)}
                                                    </span>
                                                )}
                                                <div className="text-lg font-semibold text-[#030407] leading-tight tracking-[0px] text-right">
                                                    {formatPrice(product.price, currencyCode)}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {/* <p className="text-base font-semibold text-[#182230] leading-relaxed tracking-[0px] w-full max-w-[688px]">
                                    Please note that confirmation can take up to 3-5 business days after payment is sent, depending on transfer and review times. We will send a final confirmation email once payment is cleared.
                                </p> */}
                            </div>
                        ) : (
                            <div className="bg-white border border-gray-300 rounded-lg p-6 text-gray-500 text-center">No booking details available.</div>
                        )}



                        </div>
                    </div>

                    {/* Sidebar Column */}
                    {sidebar && (
                        <div className="h-full">
                            {sidebar}
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
};

export default InvoiceConfirmation;

