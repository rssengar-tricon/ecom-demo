import PassHeader from './PassHeader';
import BenefitItem from './PassBenefitItem';
import Button from '../shared/Button';
import { useMediaQuery } from 'react-responsive';

const PassCard = ({
    title,
    dateRange,
    startDate,
    endDate,
    price,
    originalPrice,
    description,
    benefits,
    isActive,
    onClick,
    actionLabel,
    onAction,
    isEarlyBird,
    discountText,
    discountName,
    savedAmount,
    whoForLabel,
    accessLabel,
    passData
}) => {
    const isMobile = useMediaQuery({ query: '(max-width: 768px)' });

    return (
        <div
            className={`
                w-[350px] md:w-full mx-auto md:mx-0
                pl-3 pr-5 pt-3 pb-3 md:pb-4 flex flex-col gap-4
                rounded-lg transition-all duration-200
                cursor-pointer md:cursor-default
                bg-white shadow-sm
                ${isActive 
                    ? 'border-1 border-gray-950' 
                    : 'border-1 border-gray-200'
                }
            `}
            onClick={(e) => {
                // Only allow card click on mobile (below md breakpoint of 768px)
                if (isMobile) {
                    if (onAction) {
                        onAction(passData, e);
                    } else if (onClick) {
                        onClick(passData, e);
                    }
                }
            }}

        >
            <PassHeader
                title={title}
                dateRange={dateRange}
                startDate={startDate}
                endDate={endDate}
                price={price}
                originalPrice={originalPrice}
            />

            <div className="grid md:grid-cols-[250px_1fr] gap-2 md:gap-4 w-full">
                <div>
                    <h4 
                        className="font-medium text-left text-sm mb-2 leading-[1.5] tracking-[0px] align-bottom"
                        style={{ color: 'var(--Neutral_grey-950, #030407)' }}
                    >
                        {whoForLabel || "Who's this pass for?"}
                    </h4>
                    <p className="text-gray-600 text-xs text-left font-normal leading-[1.5] tracking-[0px] align-bottom">
                        {description}
                    </p>
                </div>

                <div>
                    <h4 
                        className="font-medium text-sm mb-2 leading-[1.5] tracking-[0px] align-bottom"
                        style={{ color: 'var(--Neutral_grey-950, #030407)' }}
                    >
                        {accessLabel || "Get full access to:"}
                    </h4>
                    <div className="flex flex-col md:flex-row md:flex-wrap gap-2 md:gap-4 w-full max-w-[334px]">
                        {benefits.map((benefit, index) => (
                            <BenefitItem key={index} text={benefit} />
                        ))}
                    </div>
                </div>
            </div>

            <div className="hidden md:flex w-full flex-wrap justify-between items-center gap-4">
                <div className="flex items-center gap-4 flex-wrap">
                    {actionLabel && !isActive && (
                        <Button
                            onClick={(e) => {
                                e.stopPropagation();
                                onAction?.(passData, e);
                            }}
                            className="hidden md:flex items-center justify-center w-[82px] h-[26px] bg-[#030407] text-white rounded-[8px] font-bold text-xs leading-none tracking-[0px]"
                        >
                            {actionLabel}
                        </Button>
                    )}

                    {/* Unified Footer Pill */}
                    {/* Unified Footer Pill */}
                    {/* Unified Footer Pills */}
                    {(savedAmount || isEarlyBird || (discountText && originalPrice)) && (
                        <div className="flex items-center">
                            {/* Label Pill */}
                            {(discountName || isEarlyBird || discountText) && (
                                <div className="hidden md:flex z-10 relative w-[74px] h-[25px] items-center justify-center bg-[#F9FAFB] rounded-[6px] pt-[3px] pr-[10px] pb-[4px] pl-[10px] whitespace-nowrap overflow-hidden">
                                     <span className="text-[#030407] font-medium text-xs leading-none">
                                        {discountName || (isEarlyBird ? 'Early Bird' : discountText)}
                                     </span>
                                </div>
                            )}

                            {/* Saved Amount Pill */}
                            {savedAmount && (
                                <div className="-ml-0.5 hidden md:flex relative w-[52px] h-[25px] items-center justify-center bg-[#F9FAFB] rounded-[6px] pt-[3px] pr-[10px] pb-[4px] pl-[10px] whitespace-nowrap overflow-hidden">
                                    <span className="text-[#030407] font-medium text-xs leading-none">
                                        {savedAmount}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div >
    );
};

export default PassCard;