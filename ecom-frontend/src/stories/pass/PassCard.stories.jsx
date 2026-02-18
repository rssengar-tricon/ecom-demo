import PassCard from '../../components/pass/PassCard';

export default {
    title: 'Components/Pass/passCard',
    component: PassCard,
    tags: ['autodocs'],
    argTypes: {
        onClick: { action: 'clicked' },
        onAction: { action: 'action clicked' },
        isActive: { control: 'boolean' },
        price: { control: 'text' },
        originalPrice: { control: 'text' },
        whoForLabel: { control: 'text' },
        accessLabel: { control: 'text' },
        isEarlyBird: { control: 'boolean' },
        discountText: { control: 'text' },
    },
};

const Template = (args) => <PassCard {...args} />;

export const Default = Template.bind({});
Default.args = {
    title: 'Standard Pass',
    dateRange: 'Nov 1 - Nov 5',
    price: '$99.99',
    description: 'Perfect for individuals who want full access to all standard events and workshops during the conference.',
    benefits: ['Access to all keynotes', 'Lunch included', 'Conference swag bag', 'Networking sessions'],
    isActive: false,
    actionLabel: 'Select Pass',
    whoForLabel: "Who's this pass for?",
    accessLabel: "Get full access to:",
};

export const Active = Template.bind({});
Active.args = {
    ...Default.args,
    isActive: true,
    title: 'Selected Pass',
};

export const WithDiscount = Template.bind({});
WithDiscount.args = {
    ...Default.args,
    price: '$100.00',
    description: 'Experience the event with our Standard pass.',
};

export const EarlyBird = Template.bind({});
EarlyBird.args = {
    ...Default.args,
    price: '$80.00',
    originalPrice: '$100.00',
    isEarlyBird: true,
    discountText: '-$20',
    title: 'Early Bird Pass',
};


export const FullOption = Template.bind({});
FullOption.args = {
    ...Default.args,
    price: '$199.99',
    originalPrice: '$250.00',
    isEarlyBird: true,
    discountText: 'Special Offer',
    title: 'All Options Pass',
    whoForLabel: 'For VIPs Only',
    accessLabel: 'Exclusive Perks:',
};
