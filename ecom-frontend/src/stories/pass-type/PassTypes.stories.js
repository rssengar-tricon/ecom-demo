import { useState } from 'react';
import PassTypes from '../../components/pass-types/PassTypes';

const meta = {
  title: 'Components/PassTypes',
  component: PassTypes,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: 'A component for displaying and selecting product options and add-ons.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    onSelectionChange: {
      action: 'selection changed',
      description: 'Callback when checkbox state changes for an add-on item',
    },
    onAddToBasket: {
      action: 'add to basket clicked',
      description: 'Callback when "Add to basket" button is clicked',
    },
    quantity: {
      control: 'number',
      description: 'Optional quantity for the main product',
    },
    onQuantityChange: {
      action: 'quantity changed',
      description: 'Callback when quantity is changed',
    },
    disabled: {
      control: 'boolean',
      description: 'Disables all checkboxes and buttons',
    },
    minimal: {
      control: 'boolean',
      description: 'Enables mobile/minimal view with pass details',
    },
    passName: {
      control: 'text',
      description: 'Pass name for mobile view',
    },
    passPrice: {
      control: 'text',
      description: 'Pass price for mobile view',
    },
    passOriginalPrice: {
      control: 'text',
      description: 'Original pass price for mobile view (strikethrough)',
    },
    passDateRange: {
      control: 'text',
      description: 'Pass date range for mobile view',
    },
    title: {
      control: 'text',
      description: 'Title text for the add-ons section',
    },
    buttonText: {
      control: 'text',
      description: 'Text for the action button',
    },
  },
};

export default meta;

const sampleAddOns = [
  {
    id: '1',
    name: 'AI-Hackathons with OpenAI',
    price: 599.00,
    currencyCode: 'EUR',
    description: 'Tues, December 2, from 1:30pm - 3:30pm',
  },
  {
    id: '2',
    name: 'AI Implementation in Business',
    price: 399.00,
    currencyCode: 'EUR',
    description: 'Wed, December 3, from 10:00am - 12:00pm',
  },
];

const moreAddOns = [
  {
    id: '1',
    name: 'Guacamole, Salsa & Margarita Experience',
    price: 54.00,
    currencyCode: 'USD',
    description: 'Tues, December 2, from 1:30pm - 3:30pm',
  },
  {
    id: '2',
    name: 'Yoga Flow',
    price: 54.00,
    currencyCode: 'USD',
    description: 'Tues, December 2, from 2:00pm-3:00pm',
  },
  {
    id: '3',
    name: 'Cycling Adventure',
    price: 162.00,
    currencyCode: 'USD',
    description: 'Thurs, December 4, from 1:30pm-3:30pm',
  },
];

export const Default = {
  render: (args) => {
    const [selectedAddOns, setSelectedAddOns] = useState({});

    const handleSelectionChange = (addOnId, isSelected) => {
      setSelectedAddOns(prev => ({
        ...prev,
        [addOnId]: isSelected,
      }));
      args.onSelectionChange(addOnId, isSelected);
    };

    const handleAddToBasket = (selectedItems) => {
      args.onAddToBasket(selectedItems);
      console.log('Selected items:', selectedItems);
    };

    return (
      <PassTypes
        {...args}
        selectedAddOns={selectedAddOns}
        onSelectionChange={handleSelectionChange}
        onAddToBasket={handleAddToBasket}
      />
    );
  },
  args: {
    addOns: sampleAddOns,
  },
  parameters: {
    docs: {
      description: {
        story: 'Default state with two add-on items.',
      },
    },
  },
};

export const WithPreselection = {
  render: (args) => {
    const [selectedAddOns, setSelectedAddOns] = useState({
      '1': true,
    });

    const handleSelectionChange = (addOnId, isSelected) => {
      setSelectedAddOns(prev => ({
        ...prev,
        [addOnId]: isSelected,
      }));
      args.onSelectionChange(addOnId, isSelected);
    };

    const handleAddToBasket = (selectedItems) => {
      args.onAddToBasket(selectedItems);
    };

    return (
      <PassTypes
        {...args}
        selectedAddOns={selectedAddOns}
        onSelectionChange={handleSelectionChange}
        onAddToBasket={handleAddToBasket}
      />
    );
  },
  args: {
    addOns: sampleAddOns,
  },
  parameters: {
    docs: {
      description: {
        story: 'Demonstrates the component with one item pre-selected.',
      },
    },
  },
};

export const MultipleItems = {
  render: (args) => {
    const [selectedAddOns, setSelectedAddOns] = useState({});

    const handleSelectionChange = (addOnId, isSelected) => {
      setSelectedAddOns(prev => ({
        ...prev,
        [addOnId]: isSelected,
      }));
      args.onSelectionChange(addOnId, isSelected);
    };

    const handleAddToBasket = (selectedItems) => {
      args.onAddToBasket(selectedItems);
    };

    return (
      <PassTypes
        {...args}
        selectedAddOns={selectedAddOns}
        onSelectionChange={handleSelectionChange}
        onAddToBasket={handleAddToBasket}
      />
    );
  },
  args: {
    addOns: moreAddOns,
  },
  parameters: {
    docs: {
      description: {
        story: 'Shows the component with multiple add-on items (3 items).',
      },
    },
  },
};

export const Disabled = {
  render: (args) => {
    const [selectedAddOns, setSelectedAddOns] = useState({
      '1': true,
    });

    return (
      <PassTypes
        {...args}
        selectedAddOns={selectedAddOns}
        onSelectionChange={() => { }}
        onAddToBasket={() => { }}
      />
    );
  },
  args: {
    addOns: sampleAddOns,
    disabled: true,
  },
  parameters: {
    docs: {
      description: {
        story: 'Shows the disabled state where all checkboxes and the button are disabled.',
      },
    },
  },
};

export const CustomText = {
  render: (args) => {
    const [selectedAddOns, setSelectedAddOns] = useState({});

    const handleSelectionChange = (addOnId, isSelected) => {
      setSelectedAddOns(prev => ({
        ...prev,
        [addOnId]: isSelected,
      }));
      args.onSelectionChange(addOnId, isSelected);
    };

    const handleAddToBasket = (selectedItems) => {
      args.onAddToBasket(selectedItems);
    };

    return (
      <PassTypes
        {...args}
        selectedAddOns={selectedAddOns}
        onSelectionChange={handleSelectionChange}
        onAddToBasket={handleAddToBasket}
      />
    );
  },
  args: {
    addOns: sampleAddOns,
    title: 'Upgrade Your Experience',
    buttonText: 'Add Upgrades to Cart',
  },
  parameters: {
    docs: {
      description: {
        story: 'Demonstrates custom title and button text.',
      },
    },
  },
};

export const DifferentCurrencies = {
  render: (args) => {
    const [selectedAddOns, setSelectedAddOns] = useState({});

    const handleSelectionChange = (addOnId, isSelected) => {
      setSelectedAddOns(prev => ({
        ...prev,
        [addOnId]: isSelected,
      }));
      args.onSelectionChange(addOnId, isSelected);
    };

    const handleAddToBasket = (selectedItems) => {
      args.onAddToBasket(selectedItems);
    };

    return (
      <PassTypes
        {...args}
        selectedAddOns={selectedAddOns}
        onSelectionChange={handleSelectionChange}
        onAddToBasket={handleAddToBasket}
      />
    );
  },
  args: {
    addOns: [
      {
        id: '1',
        name: 'Premium Support (USD)',
        price: 99.99,
        currencyCode: 'USD',
      },
      {
        id: '2',
        name: 'Extended Warranty (GBP)',
        price: 149.99,
        currencyCode: 'GBP',
      },
      {
        id: '3',
        name: 'Gift Wrapping (EUR)',
        price: 9.99,
        currencyCode: 'EUR',
      },
    ],
  },
  parameters: {
    docs: {
      description: {
        story: 'Shows how the component handles different currencies.',
      },
    },
  },
};

export const SingleItem = {
  render: (args) => {
    const [selectedAddOns, setSelectedAddOns] = useState({});

    const handleSelectionChange = (addOnId, isSelected) => {
      setSelectedAddOns(prev => ({
        ...prev,
        [addOnId]: isSelected,
      }));
      args.onSelectionChange(addOnId, isSelected);
    };

    const handleAddToBasket = (selectedItems) => {
      args.onAddToBasket(selectedItems);
    };

    return (
      <PassTypes
        {...args}
        selectedAddOns={selectedAddOns}
        onSelectionChange={handleSelectionChange}
        onAddToBasket={handleAddToBasket}
      />
    );
  },
  args: {
    addOns: [
      {
        id: '1',
        name: 'Gift Wrapping Service',
        price: 9.99,
        currencyCode: 'EUR',
      },
    ],
  },
  parameters: {
    docs: {
      description: {
        story: 'Shows the component with just one add-on item.',
      },
    },
  },
};

export const EmptyState = {
  render: (args) => {
    return (
      <PassTypes
        {...args}
        selectedAddOns={{}}
        onSelectionChange={() => { }}
        onAddToBasket={() => { }}
        quantity={undefined}
      />
    );
  },
  args: {
    addOns: [],
  },
  parameters: {
    docs: {
      description: {
        story: 'Displays the empty state when no pass is selected. Shows a cart icon, message, and disabled button with the design specifications: width 440px, height 267px, padding 32px, border-radius 8px, 1px border, using Noto Sans font.',
      },
    },
  },
};

export const EmptyAddOns = {
  args: {
    addOns: [],
    selectedAddOns: {},
    onSelectionChange: () => { },
    onAddToBasket: () => { },
  },
  parameters: {
    docs: {
      description: {
        story: 'Demonstrates behavior when no add-ons are provided.',
      },
    },
  },
};

export const WithQuantitySelector = {
  render: (args) => {
    const [selectedAddOns, setSelectedAddOns] = useState({});
    const [quantity, setQuantity] = useState(1);

    const handleSelectionChange = (addOnId, isSelected) => {
      setSelectedAddOns(prev => ({
        ...prev,
        [addOnId]: isSelected,
      }));
      args.onSelectionChange(addOnId, isSelected);
    };

    const handleAddToBasket = (selectedItems) => {
      args.onAddToBasket(selectedItems);
      console.log('Selected items:', selectedItems, 'Quantity:', quantity);
    };

    return (
      <PassTypes
        {...args}
        selectedAddOns={selectedAddOns}
        onSelectionChange={handleSelectionChange}
        onAddToBasket={handleAddToBasket}
        quantity={quantity}
        onQuantityChange={setQuantity}
      />
    );
  },
  args: {
    addOns: moreAddOns,
  },
  parameters: {
    docs: {
      description: {
        story: 'Shows the component with a quantity selector.',
      },
    },
  },
};
