import { useState } from 'react';
import DiscountCodeInput from './DiscountCodeInput';

const meta = {
  title: 'RateSelector/DiscountCodeInput',
  component: DiscountCodeInput,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
};

export default meta;

export const Empty = {
  args: {
    value: '',
    onChange: (value) => console.log('Changed:', value),
    onApply: () => console.log('Apply clicked'),
  },
};

export const WithValue = {
  args: {
    value: 'SAVE20',
    onChange: (value) => console.log('Changed:', value),
    onApply: () => console.log('Apply clicked'),
  },
};

// Interactive version
export const Interactive = () => {
  const [value, setValue] = useState('');
  
  return (
    <DiscountCodeInput
      value={value}
      onChange={setValue}
      onApply={() => alert(`Applying code: ${value}`)}
    />
  );
};
