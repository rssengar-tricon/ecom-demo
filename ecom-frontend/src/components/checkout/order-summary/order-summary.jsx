import React, { useState, useEffect } from 'react';
import LineItemsPreview from './line-items-preview';
import DiscountCodeInput from '../../discount-code-input-form/DiscountCodeInput';
import Tax from './tax';
import { formatPrice } from '../../../util/priceUtil';

import config from '../../../config';

const OrderSummary = ({
    lineItems = [],
    subtotal,      // { centAmount, currencyCode }
    totalDiscount, // { centAmount, currencyCode }
    total,         // { centAmount, currencyCode } (Cart Total from SDK)
    tax,           // Object containing { taxAmount: number, grandTotal: number, taxPortions: [] }
    appliedDiscounts = [],
    onApplyDiscount,
    onRemoveDiscount,
    error,
    isLoading,
    onClearError
}) => {
    const locale = config.locale;
    const [showTaxBreakdown, setShowTaxBreakdown] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);

    // Fetch product metadata for add-ons



    const format = (priceObj) => {
        if (!priceObj || !priceObj.currencyCode) return '-';
        return formatPrice(priceObj, locale);
    };

    const hasDiscount = totalDiscount && totalDiscount.centAmount > 0;
    const currencyCode = total?.currencyCode || 'USD';

    // Resolve Tax & Total
    let taxDisplay = null;
    let finalTotalDisplay = format(total);

    const hasTaxData = tax && tax.lineItems && tax.lineItems.length > 0;

    if (tax && (tax.taxAmount || tax.taxAmount === 0)) {
        const taxVal = Number(tax.taxAmount);
        if (!isNaN(taxVal)) {
            taxDisplay = formatPrice({
                centAmount: Math.round(taxVal * 100),
                currencyCode
            }, locale);

            if (tax.grandTotal) {
                finalTotalDisplay = formatPrice({
                    centAmount: Math.round(Number(tax.grandTotal) * 100),
                    currencyCode
                }, locale);
            }
        }
    }

    const ChevronDownIcon = ({ className }) => (
        <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
        >
            <path
                d="M6 9L12 15L18 9"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );

    const taxToggle = (
        <div className="flex items-center gap-2">
            <label className="relative inline-block w-8 h-[18px]">
                <input
                    type="checkbox"
                    checked={showTaxBreakdown}
                    onChange={() => setShowTaxBreakdown(!showTaxBreakdown)}
                    className="opacity-0 w-0 h-0 peer"
                />
                <span className="absolute cursor-pointer top-0 left-0 right-0 bottom-0 bg-[#E5E7EB] transition-all duration-400 rounded-[34px] peer-checked:bg-[#030407] before:absolute before:content-[''] before:h-3.5 before:w-3.5 before:left-[2px] before:bottom-[2px] before:bg-white before:transition-all before:duration-400 before:rounded-full peer-checked:before:translate-x-[14px]"></span>
            </label>
            <span className="text-[12px] text-[#182230] font-medium leading-none">Tax breakdown</span>
        </div>
    );

    return (
        <div className={`w-[335px] min-[576px]:w-[410px] ${isExpanded ? 'h-fit' : 'h-[60px]'} min-[576px]:h-fit border border-gray-200 rounded-[8px] min-[576px]:rounded-[12px] bg-[#F9FAFB] box-border font-noto text-[#111827] flex flex-col gap-[16px] min-[576px]:gap-[2px] transition-all duration-300 overflow-hidden mx-auto`}
            style={{ boxShadow: 'var(--Level1PositionX) var(--Level1PositionY) var(--Level1Blur) var(--Level1Spread) var(--Level1ShadowElevationLevel1)' }} >

            {/* Mobile Header - Toggle Accordion */}
            <div
                className="flex min-[576px]:hidden justify-between items-center px-[16px] py-[12px] h-[58px] box-border cursor-pointer"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <h3 className="font-aleo text-[16px] font-semibold m-0 text-[#182230]">Order summary</h3>
                <div className="w-[36px] h-[36px] rounded-[100px] bg-[#FCFCFD] flex items-center justify-center">
                    <ChevronDownIcon className={`w-5 h-5 text-[#000F1A] transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                </div>
            </div>

            {/* Desktop Header - Always visible on desktop inside the main padding */}
            {/* Wrapper for content - Hidden on mobile unless expanded, always visible on desktop */}
            <div className={`${isExpanded ? 'block border-gray-200' : 'hidden'} min-[576px]:block px-[16px] pb-[12px] pt-[0px] md:pt-[24px] md:px-8 md:py-6 md:border-none`}>

                {/* Desktop Header Content (hidden on mobile) */}
                <div className="hidden min-[576px]:flex justify-between items-center mb-6">
                    <h3 className="font-aleo text-[18px] font-semibold m-0 text-[#182230]">Order summary</h3>
                    {hasTaxData && taxToggle}
                </div>

                {/* Mobile Tax Toggle (hidden on desktop) */}
                <div className="flex min-[576px]:hidden mb-[22px]">
                    {hasTaxData && taxToggle}
                </div>

                <div className="mb-4 min-[576px]:mb-6">
                    <LineItemsPreview lineItems={lineItems} showTaxBreakdown={showTaxBreakdown} />
                </div>

                {!hasTaxData && appliedDiscounts.length === 0 && (
                    <div className="mb-[6px]">
                        <span className="text-[14px] font-medium leading-[24px] text-[#667085] m-0">Promotion Code</span>
                    </div>
                )}

                {(!hasTaxData || appliedDiscounts.length > 0) && (
                    <DiscountCodeInput
                        activeCodes={appliedDiscounts.map((d, index) => ({
                            code: d.code,
                            discount: d.percentage
                                ? (d.isProductDiscount
                                    ? `-${d.percentage}% applied for product`
                                    : `-${d.percentage}% discount`)
                                : 'Discount applied',
                            onRemove: hasTaxData ? undefined : () => onRemoveDiscount(d.id)
                        }))}
                        onApply={onApplyDiscount}
                        showActiveCodes={true}
                        error={error}
                        isLoading={isLoading}
                        onClearError={onClearError}
                    />
                )}

                <div className="mt-[32px] flex flex-col gap-[4px]">
                    {hasDiscount && (
                        <div className="flex justify-between items-center text-[14px] font-normal text-[#667085]">
                            <span>Total Discount:</span>
                            <span className="font-normal text-[#667085] flex items-center gap-[4px]">
                                - {format(totalDiscount)}
                            </span>
                        </div>
                    )}

                    <div className="flex justify-between items-center text-[14px] font-normal text-[#667085]">
                        <span>Sub Total:</span>
                        <span className="font-normal text-[#667085]">{format(subtotal)}</span>
                    </div>

                    {/* Dynamic Label for Tax */}
                    <Tax
                        taxRate={tax?.taxRate}
                        value={taxDisplay}
                    />

                    {/* Tax Breakdown Sub-items */}
                    {showTaxBreakdown && tax?.taxPortions?.length > 0 && (
                        <div className="flex flex-col gap-2 pl-4 py-2 bg-gray-50 rounded-md">
                            {tax.taxPortions.map((portion, idx) => (
                                <div key={idx} className="flex justify-between items-center text-[12px] text-[#6B7280]">
                                    <span>{portion.name || 'VAT'} ({portion.rate * 100}%):</span>
                                    <span>{formatPrice({ centAmount: Math.round(portion.amount * 100), currencyCode }, locale)}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="flex justify-between items-center mt-4 border-gray-100 font-aleo text-[#182230]">
                        <span className="text-[24px] font-semibold">Total</span>
                        <span className="text-[18px] font-semibold text-right">{finalTotalDisplay}</span>
                    </div>
                </div>
            </div>

        </div>
    );
};

export default OrderSummary;

