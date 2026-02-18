import TimerCard from '../../components/shared/TimerCard';
import { useState, useEffect } from 'react';

export default {
    title: 'Shared/TimerCard',
    component: TimerCard,
    parameters: {
        layout: 'centered',
    },
    tags: ['autodocs'],
};

export const Static = {
    args: {
        value: 10,
        prevValue: 10,
        label: 'Days',
    },
};

export const Changing = {
    render: () => {
        const [value, setValue] = useState(10);
        const [prevValue, setPrevValue] = useState(10);

        useEffect(() => {
            const interval = setInterval(() => {
                setPrevValue(value);
                setValue(v => (v > 0 ? v - 1 : 10));
            }, 2000);
            return () => clearInterval(interval);
        }, [value]);

        return <TimerCard value={value} prevValue={prevValue} label="Seconds" />;
    }
};
