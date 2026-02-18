import BillingAddressForm from '../../components/billing-details/BillingAddressForm';

export default {
    title: 'BillingDetails/BillingAddressForm',
    component: BillingAddressForm,
    argTypes: {
        onValidityChange: { action: 'validityChanged' },
        onAddressChange: { action: 'addressChanged' }
    },
};

const Template = (args) => (
    <div style={{ maxWidth: '588px' }}>
        <BillingAddressForm {...args} />
    </div>
);

export const Default = Template.bind({});
Default.args = {};
