import YourDetails from '../../components/billing-details/YourDetails';

export default {
    title: 'BillingDetails/YourDetails',
    component: YourDetails,
    argTypes: {
        onDataChange: { action: 'dataChanged' },
    },
};

const Template = (args) => (
    <div style={{ maxWidth: '588px' }}>
        <YourDetails {...args} />
    </div>
);

export const Default = Template.bind({});
Default.args = {};
