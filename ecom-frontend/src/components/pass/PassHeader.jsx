import thunderIcon from '../../assets/icons/pass/thunder.svg';
import DateRange from '../shared/DateRange';

const PassHeader = ({ title, dateRange, startDate, endDate, price, originalPrice }) => {
    return (
        <div className="w-full flex flex-col md:flex-row md:items-start md:justify-between gap-4 md:gap-0">
            {/* Mobile: Price Top. Desktop: Title Left */}
            <div className="flex flex-col md:hidden">
                <div className="flex items-center gap-2 mb-2">
                    <img src={thunderIcon} alt="thunder" className="w-[20px] h-[20px]" />
                    <span className="text-2xl font-semibold text-gray-900 leading-tight tracking-[0px] align-bottom">{price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    {originalPrice && (
                        <span className="text-gray-400 text-xs font-normal line-through ml-2 tracking-[0px] align-bottom">
                            {originalPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                    )}
                </div>
                <h3 
                    className="text-2xl font-semibold mb-2 leading-tight tracking-[0px] align-bottom"
                    style={{ color: 'var(--Neutral_grey-950, #030407)' }}
                >
                    {title}
                </h3>
                <div className="text-[#667085] text-xs font-normal leading-[1.5] tracking-[0px] align-bottom">
                    {startDate ? <DateRange startDate={startDate} endDate={endDate} format="short" className="text-[#667085] text-xs font-normal leading-[1.5] tracking-[0px] align-bottom" /> : dateRange}
                </div>
            </div>

            {/* Desktop: Title Left */}
            <div className="hidden md:flex flex-col items-start">
                <h3 
                    className="text-2xl font-semibold mb-2 leading-tight tracking-[0px] align-bottom"
                    style={{ color: 'var(--Neutral_grey-950, #030407)' }}
                >
                    {title}
                </h3>
                <div className="text-[#667085] text-xs font-normal leading-[1.5] tracking-[0px] align-bottom">
                    {startDate ? <DateRange startDate={startDate} endDate={endDate} format="short" className="text-[#667085] text-xs font-normal leading-[1.5] tracking-[0px] align-bottom" /> : dateRange}
                </div>
            </div>

            {/* Desktop: Price Right */}
            <div className="hidden md:flex flex-col items-end">
                <div className="flex items-center gap-2 mb-1">
                    <img src={thunderIcon} alt="thunder" className="w-[20px] h-[20px]" />
                    <span className="text-2xl font-semibold text-gray-900 leading-tight tracking-[0px] align-bottom">{price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                {originalPrice && (
                    <div className="text-gray-400 text-xs font-normal line-through tracking-[0px] align-bottom">
                        {originalPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default PassHeader;