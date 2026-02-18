import GroupDiscount from '../../components/discount/GroupDiscount';
import DiscountInfo from '../../components/discount/DiscountInfo';

const meta = {
  title: 'Components/Discount',
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
};

export default meta;

// Sample data
const sampleGroupDiscountData = {
  heading: 'Group discount',
  subheading: '-£200 for the 4th and all subsequent attendees',
};

const sampleDiscountBlocks = [
  {
    heading: 'Discount for X',
    subheading: 'Granted after validation',
    'description-bullets': [
      'Valid Government ID required upon entry',
      'Cannot be combined with other offers',
      'Subject to approval by event organizers',
      'Limited availability - first come first serve',
    ],
  },
  {
    heading: 'Student Discount',
    subheading: 'With valid student ID',
    'description-bullets': [
      'Valid student ID required',
      'One discount per student',
      'Available for all ticket types',
    ],
  },
];

export const GroupDiscountComponent = {
  render: () => <GroupDiscount data={sampleGroupDiscountData} />,
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Displays a group discount card with icon, heading, and subheading. Dimensions: 376px width, 44px height.',
      },
    },
  },
};

export const DiscountInfoAccordion = {
  render: () => <DiscountInfo discountBlocks={sampleDiscountBlocks} />,
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Accordion component displaying discount information with expandable sections. When closed: 44px height, When open: 172px height.',
      },
    },
  },
};

export const SingleDiscountBlock = {
  render: () => (
    <DiscountInfo
      discountBlocks={[
        {
          heading: 'Early Bird Discount',
          subheading: 'Book before December 1st',
          'description-bullets': [
            'Save up to $100 on ticket prices',
            'Limited quantity available',
            'Non-transferable',
          ],
        },
      ]}
    />
  ),
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Accordion with a single discount block.',
      },
    },
  },
};

export const EmptyDiscountInfo = {
  render: () => <DiscountInfo discountBlocks={[]} />,
  args: {},
  parameters: {
    docs: {
      description: {
        story: 'Accordion with no discount blocks renders nothing.',
      },
    },
  },
};
