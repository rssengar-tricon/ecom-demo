import { useState, useEffect } from 'react';
import TimerCard from '../shared/TimerCard';

const DiscountBanner = ({ discountData }) => {
    const [timeState, setTimeState] = useState({
        current: { days: 0, hours: 0, minutes: 0, seconds: 0 },
        previous: { days: 0, hours: 0, minutes: 0, seconds: 0 }
    });

    useEffect(() => {
        if (!discountData?.countdown) return;

        const target = new Date(discountData.countdown);

        const calculate = () => {
            const now = new Date();
            const difference = target - now;

            if (difference > 0) {
                return {
                    days: Math.floor(difference / (1000 * 60 * 60 * 24)),
                    hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
                    minutes: Math.floor((difference / 1000 / 60) % 60),
                    seconds: Math.floor((difference / 1000) % 60)
                };
            }
            return { days: 0, hours: 0, minutes: 0, seconds: 0 };
        };

        // Initial calculation
        const initialTime = calculate();
        setTimeState({ current: initialTime, previous: initialTime });

        const timer = setInterval(() => {
            const newTime = calculate();
            setTimeState(prev => ({
                current: newTime,
                previous: prev.current
            }));
        }, 1000);

        return () => clearInterval(timer);
    }, [discountData?.countdown]);

    if (!discountData) return null;

    return (
        <div className="relative w-full h-[190px] md:h-[298px] flex flex-col items-center justify-center bg-[#F9FAFB] py-[12px] md:py-[64px] gap-[8px] md:gap-[64px] overflow-hidden">
            {/* Inner Content */}
            <div className="relative z-20 w-full md:w-[768px] h-auto md:h-[170px] max-w-[768px] flex flex-col items-center gap-[12px] md:gap-[16px] text-center px-4 md:px-0">
                <div className="flex flex-col items-center gap-[4px] md:gap-[24px]">
                    <h1 className="font-aleo text-[22px] md:text-[36px] font-semibold md:leading-[48px] tracking-[-0.3px] text-[#030407] m-0">
                        {discountData.heading}
                    </h1>
                    <p className="font-noto text-[14px] md:text-[16px] font-normal md:font-extralight md:leading-[24px] tracking-normal text-[#667085] m-0">
                        {discountData.description}
                    </p>
                </div>

                {discountData.countdown && (
                    <div className="flex gap-[32px] mt-[4px] md:mt-[16px]">
                        <TimerCard value={timeState.current.days} prevValue={timeState.previous.days} label="Days" />
                        <TimerCard value={timeState.current.hours} prevValue={timeState.previous.hours} label="Hours" />
                        <TimerCard value={timeState.current.minutes} prevValue={timeState.previous.minutes} label="Mins" />
                        <TimerCard value={timeState.current.seconds} prevValue={timeState.previous.seconds} label="Secs" />
                    </div>
                )}
            </div>
        </div>
    );
};

export default DiscountBanner;
