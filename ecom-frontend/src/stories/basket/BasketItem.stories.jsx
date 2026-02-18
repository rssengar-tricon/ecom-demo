import { useState } from 'react';
import '../../index.css'; // Import Tailwind CSS for proper styling
import BasketItem from '../../components/cart/basket/BasketItem';
 
const meta = {
  title: 'Cart/BasketItem',
  component: BasketItem,
  parameters: {
    layout: 'padded',
    backgrounds: {
      default: 'light',
      values: [
        { name: 'light', value: '#ffffff' },
        { name: 'gray', value: '#f9f9f9' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    title: { control: 'text' },
    startDate: { control: 'text' },
    endDate: { control: 'text' },
    venue: { control: 'text' },
    location: { control: 'text' },
    price: { control: 'number' },
    quantity: { control: 'number', min: 1, max: 10 },
    promoValue: { control: 'text' },
    addOns: { control: 'object' },
    onQuantityChange: { action: 'quantity changed' },
    onRemove: { action: 'item removed' },
  },
};
 
export default meta;
 
const StatefulTemplate = (args) => {
  const [quantity, setQuantity] = useState(args.quantity ?? 1);
 
  const handleQuantityChange = (nextQty) => {
    setQuantity(nextQty);
    if (args.onQuantityChange) {
      args.onQuantityChange(nextQty);
    }
  };
 
  return (
    <BasketItem
      {...args}
      quantity={quantity}
      onQuantityChange={handleQuantityChange}
    />
  );
};
 
// Default: Basic basket item without add-ons
export const Default = {
  args: {
    title: 'SFR West Conference Pass',
    startDate: '2025-12-02',
    endDate: '2025-12-04',
    venue: 'Huntington Place Detroit',
    location: 'USA',
    price: 399.00,
    quantity: 1,
    onRemove: () => {},
  },
  render: StatefulTemplate,
};
 
// With add-ons
export const WithAddOns = {
  args: {
    title: 'Auto Expo',
    startDate: '2025-12-02',
    endDate: '2025-12-04',
    venue: 'Huntington Place Detroit',
    location: 'USA',
    price: 999.00,
    quantity: 1,
    addOns: [
      { name: 'Components Show', price: 399.00 },
    ],
    onRemove: () => {},
  },
  render: StatefulTemplate,
};
 
// With promo
export const WithPromo = {
  args: {
    title: 'SFR West Conference Pass',
    startDate: '2025-12-02',
    endDate: '2025-12-04',
    venue: 'Huntington Place Detroit',
    location: 'USA',
    price: 399.00,
    quantity: 1,
    promoLabel: 'Promo',
    promoValue: '-$200.00',
    onRemove: () => {},
  },
  render: StatefulTemplate,
};
 
// Multiple quantity
export const MultipleQuantity = {
  args: {
    title: 'Components Show',
    startDate: '2026-01-10',
    endDate: '2026-01-12',
    venue: 'New York',
    location: 'USA',
    price: 199.00,
    quantity: 3,
    onRemove: () => {},
  },
  render: StatefulTemplate,
};
 
// With add-ons and quantity
export const WithAddOnsAndQuantity = {
  args: {
    title: 'Design Systems Workshop',
    startDate: '2026-01-15',
    endDate: '2026-01-17',
    venue: 'Los Angeles',
    location: 'USA',
    price: 599.00,
    quantity: 2,
    addOns: [
      { name: 'Advanced CSS Techniques', price: 199.00 },
    ],
    onRemove: () => {},
  },
  render: StatefulTemplate,
};
 
// Minimal (without discount message)
export const Minimal = {
  args: {
    title: 'Webinar Series Pass',
    startDate: '2026-01-20',
    endDate: '2026-01-22',
    venue: 'Virtual',
    price: 99.00,
    quantity: 1,
    onRemove: () => {},
  },
  render: StatefulTemplate,
};
 
// With custom add-ons and promo
export const ComplexScenario = {
  args: {
    title: 'Enterprise Summit 2026',
    startDate: '2026-02-01',
    endDate: '2026-02-03',
    venue: 'Chicago',
    location: 'USA',
    price: 2499.00,
    quantity: 1,
    promoLabel: 'Early Bird',
    promoValue: '-$500.00',
    addOns: [
      { name: 'VIP Dinner & Networking', price: 299.00 },
      { name: 'Private Consulting Session', price: 499.00 },
      { name: 'Premium Materials Pack', price: 99.00 },
    ],
    onRemove: () => {},
  },
  render: StatefulTemplate,
};
 
// Mobile view
export const MobileView = {
  args: {
    title: 'SFR West Conference Pass',
    startDate: '2025-12-02',
    endDate: '2025-12-04',
    venue: 'Huntington Place Detroit',
    location: 'USA',
    price: 399.00,
    quantity: 1,
    addOns: [
      { name: 'Guacamole, Salsa & Margarita Experience', price: 54.00 },
      { name: 'Cycling Adventure', price: 162.00 },
    ],
    onRemove: () => {},
  },
  render: StatefulTemplate,
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};
 
// Long title scenario
export const LongTitle = {
  args: {
    title: 'Advanced Machine Learning and Artificial Intelligence Conference with Hands-on Workshops',
    startDate: '2026-03-25',
    endDate: '2026-03-27',
    venue: 'Boston',
    location: 'USA',
    price: 1899.00,
    quantity: 1,
    addOns: [
      { name: 'Advanced Deep Learning Masterclass', price: 599.00 },
    ],
    onRemove: () => {},
  },
  render: StatefulTemplate,
};