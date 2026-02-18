import { useState } from 'react';
import '../../index.css'; // Import Tailwind CSS for proper styling
import PassConfigurationModal from '../../components/pass-types/PassConfigurationModal';

const meta = {
  title: 'Pass/PassConfigurationModal',
  component: PassConfigurationModal,
  parameters: {
    layout: 'fullscreen',
    backgrounds: {
      default: 'light',
      values: [
        { name: 'light', value: '#ffffff' },
        { name: 'dark', value: '#1a1a1a' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    isOpen: { control: 'boolean' },
    onClose: { action: 'modal closed' },
    title: { control: 'text' },
    description: { control: 'text' },
    activeCurrency: { control: 'text' },
    selectedOption: { control: 'text' },
    onOptionChange: { action: 'option changed' },
    selectedAddOns: { control: 'object' },
    onSelectionChange: { action: 'add-on selection changed' },
    onAddToBasket: { action: 'add to basket clicked' },
    buttonText: { control: 'text' },
    disabled: { control: 'boolean' },
    quantity: { control: 'number', min: 1, max: 20 },
    onQuantityChange: { action: 'quantity changed' },
  },
};

export default meta;

// Mock data for options - rawOptions should be array of arrays (each item is an array of attributes)
const mockOptions = [
  [
    { name: 'sessionName', value: 'Private Credit Summit' },
    { name: 'sessionDate', value: '2026-09-28' },
  ],
  [
    { name: 'sessionName', value: 'LP/GP Relations Fundraising Summit' },
    { name: 'sessionDate', value: '2026-09-29' },
  ],
  [
    { name: 'sessionName', value: 'Venture Capital Summit' },
    { name: 'sessionDate', value: '2026-09-29' },
  ],
];

// Mock data for add-ons - rawAddOns should be full product objects matching Commerce Tools structure
const mockAddOns = [
  {
    id: '981e6db6-a5f0-4b31-8dcc-830bafc72d45',
    key: 'workshop-day-pass',
    masterData: {
      current: {
        name: {
          'en-US': 'Workshop Day Pass',
        },
        description: {
          'en-US': 'Thu, December 3 from 12:30 pm - 4:30 pm',
        },
        masterVariant: {
          id: 1,
          attributes: [
            { name: 'passValidityStartDate', value: '2026-12-03T12:30:00.000Z' },
            { name: 'passValidityEndDate', value: '2026-12-03T16:30:00.000Z' },
          ],
          prices: [
            {
              value: {
                centAmount: 120000,
                currencyCode: 'USD',
              },
            },
          ],
        },
      },
    },
  },
  {
    id: '5fd6848c-bd72-4ed6-a273-329a9aee7cb2',
    key: 'networking-party-pass',
    masterData: {
      current: {
        name: {
          'en-US': 'Networking Party Pass',
        },
        description: {
          'en-US': 'Wed, December 2 from 12:30 pm - 3:30 pm',
        },
        masterVariant: {
          id: 1,
          attributes: [
            { name: 'passValidityStartDate', value: '2026-12-02T12:30:00.000Z' },
            { name: 'passValidityEndDate', value: '2026-12-02T15:30:00.000Z' },
          ],
          prices: [
            {
              value: {
                centAmount: 50000,
                currencyCode: 'USD',
              },
            },
          ],
        },
      },
    },
  },
  {
    id: 'a1b2c3d4-e5f6-4a7b-8c9d-e0f1a2b3c4d5',
    key: 'guacamole-experience',
    masterData: {
      current: {
        name: {
          'en-US': 'Guacamole, Salsa & Margarita Experience',
        },
        description: {
          'en-US': 'Tues, December 2 from 1:30pm - 3:30pm',
        },
        masterVariant: {
          id: 1,
          attributes: [
            { name: 'passValidityStartDate', value: '2026-12-02T13:30:00.000Z' },
            { name: 'passValidityEndDate', value: '2026-12-02T15:30:00.000Z' },
          ],
          prices: [
            {
              value: {
                centAmount: 54000,
                currencyCode: 'USD',
              },
            },
          ],
        },
      },
    },
  },
];

// Stateful wrapper to manage modal state and selections
const StatefulTemplate = (args) => {
  const [isOpen, setIsOpen] = useState(args.isOpen ?? true);
  const [selectedOption, setSelectedOption] = useState(args.selectedOption ?? null);
  const [selectedAddOns, setSelectedAddOns] = useState(args.selectedAddOns ?? {});
  const [quantity, setQuantity] = useState(args.quantity ?? 1);

  const handleOptionChange = (optionId) => {
    setSelectedOption(optionId);
    if (args.onOptionChange) {
      args.onOptionChange(optionId);
    }
  };

  const handleSelectionChange = (addOnId, isChecked) => {
    setSelectedAddOns((prev) => ({
      ...prev,
      [addOnId]: isChecked,
    }));
    if (args.onSelectionChange) {
      args.onSelectionChange(addOnId, isChecked);
    }
  };

  const handleQuantityChange = (newQty) => {
    setQuantity(newQty);
    if (args.onQuantityChange) {
      args.onQuantityChange(newQty);
    }
  };

  const handleAddToBasket = () => {
    if (args.onAddToBasket) {
      args.onAddToBasket({
        option: selectedOption,
        addOns: selectedAddOns,
        quantity,
      });
    }
    setIsOpen(false);
  };

  const handleClose = () => {
    setIsOpen(false);
    if (args.onClose) {
      args.onClose();
    }
  };

  return (
    <div>
      <button
        onClick={() => setIsOpen(true)}
        className="m-8 px-4 py-2 bg-black text-white rounded hover:bg-gray-800"
      >
        Open Modal
      </button>

      <PassConfigurationModal
        {...args}
        isOpen={isOpen}
        onClose={handleClose}
        selectedOption={selectedOption}
        onOptionChange={handleOptionChange}
        selectedAddOns={selectedAddOns}
        onSelectionChange={handleSelectionChange}
        quantity={quantity}
        onQuantityChange={handleQuantityChange}
        onAddToBasket={handleAddToBasket}
      />
    </div>
  );
};

// Basic modal with options and add-ons
export const Default = {
  args: {
    isOpen: true,
    title: 'SFR West Conference Pass',
    description: 'Dec 2 - Dec 4, 2026 • Marriott Marquis, San Francisco',
    price: 319900, // In cents
    currency: 'USD',
    rawOptions: mockOptions,
    rawAddOns: mockAddOns,
    activeCurrency: 'USD',
    selectedOption: null,
    selectedAddOns: {},
    buttonText: 'Add to basket',
    disabled: false,
    quantity: 1,
  },
  render: StatefulTemplate,
};

// Modal with pre-selected option
export const WithSelectedOption = {
  args: {
    ...Default.args,
    selectedOption: 'session-0',
  },
  render: StatefulTemplate,
};

// Modal with pre-selected add-ons
export const WithSelectedAddOns = {
  args: {
    ...Default.args,
    selectedAddOns: {
      '981e6db6-a5f0-4b31-8dcc-830bafc72d45': true,
      '5fd6848c-bd72-4ed6-a273-329a9aee7cb2': true,
    },
  },
  render: StatefulTemplate,
};

// Modal with higher quantity
export const WithHigherQuantity = {
  args: {
    ...Default.args,
    quantity: 3,
  },
  render: StatefulTemplate,
};

// Modal in disabled state
export const Disabled = {
  args: {
    ...Default.args,
    disabled: true,
  },
  render: StatefulTemplate,
};

// Modal with no add-ons (options only)
export const OptionsOnly = {
  args: {
    isOpen: true,
    title: 'SFR West & Award Show',
    description: '1 - 4th December',
    rawOptions: mockOptions,
    rawAddOns: [],
    activeCurrency: 'USD',
    selectedOption: null,
    selectedAddOns: {},
    buttonText: 'Add to basket',
    disabled: false,
    quantity: 1,
  },
  render: StatefulTemplate,
};

// Modal with no options (add-ons only)
export const AddOnsOnly = {
  args: {
    isOpen: true,
    title: 'SFR West Conference Pass',
    description: 'Dec 2 - Dec 4, 2026 • Marriott Marquis, San Francisco',
    rawOptions: [],
    rawAddOns: mockAddOns,
    activeCurrency: 'USD',
    selectedOption: null,
    selectedAddOns: {},
    buttonText: 'Add to basket',
    disabled: false,
    quantity: 1,
  },
  render: StatefulTemplate,
};

// Modal with custom currency
export const EuroCurrency = {
  args: {
    ...Default.args,
    activeCurrency: 'EUR',
  },
  render: StatefulTemplate,
};

// Modal with custom button text
export const CustomButtonText = {
  args: {
    ...Default.args,
    buttonText: 'Update Cart',
  },
  render: StatefulTemplate,
};

// Static closed state (not opened)
export const Closed = {
  args: {
    isOpen: false,
    title: 'SFR West Conference Pass',
    description: 'Dec 2 - Dec 4, 2026 • Marriott Marquis, San Francisco',
    rawOptions: mockOptions,
    rawAddOns: mockAddOns,
    activeCurrency: 'USD',
  },
  render: (args) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
      <div>
        <button
          onClick={() => setIsOpen(true)}
          className="m-8 px-4 py-2 bg-black text-white rounded hover:bg-gray-800"
        >
          Open Modal
        </button>

        <PassConfigurationModal
          {...args}
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          selectedOption={null}
          onOptionChange={() => {}}
          selectedAddOns={{}}
          onSelectionChange={() => {}}
          quantity={1}
          onQuantityChange={() => {}}
          onAddToBasket={() => {}}
        />
      </div>
    );
  },
};

// Responsive test - mobile view
export const MobileView = {
  ...Default,
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
  render: StatefulTemplate,
};

// Responsive test - tablet view
export const TabletView = {
  ...Default,
  parameters: {
    viewport: {
      defaultViewport: 'tablet',
    },
  },
  render: StatefulTemplate,
};
