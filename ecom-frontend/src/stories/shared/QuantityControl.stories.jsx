import { useState } from 'react';
import QuantityControl from '../../components/shared/QuantityControl';

export default {
    title: 'Shared/QuantityControl',
    component: QuantityControl,
    parameters: {
        layout: 'centered',
    },
    tags: ['autodocs'],
};

export const Default = {
    args: {
        quantity: 1,
    },
    render: (args) => {
        const [quantity, setQuantity] = useState(args.quantity);

        const handleIncrease = () => setQuantity(q => q + 1);
        const handleDecrease = () => setQuantity(q => Math.max(0, q - 1));

        return (
            <QuantityControl
                {...args}
                quantity={quantity}
                onIncrease={handleIncrease}
                onDecrease={handleDecrease}
            />
        );
    }
};
