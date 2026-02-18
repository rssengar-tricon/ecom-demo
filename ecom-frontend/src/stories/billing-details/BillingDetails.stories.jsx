import BillingDetails from '../../components/billing-details/BillingDetails';

export default {
    title: 'BillingDetails/BillingDetails',
    component: BillingDetails,
    argTypes: {
        onContinueToPayment: { action: 'continueToPayment' },
    },
};

const Template = (args) => (
    <div style={{ maxWidth: '588px' }}>
        <BillingDetails {...args} />
    </div>
);

export const Default = Template.bind({});
Default.args = {};
