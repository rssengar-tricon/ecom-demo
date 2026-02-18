import BillingDetailsFilled from '../../components/billing-details/BillingDetailsFilled';

export default {
    title: 'Components/BillingDetails',
    component: BillingDetailsFilled,
    parameters: {
        layout: 'centered',
    },
    argTypes: {
        onEdit: { action: 'edit clicked' },
    },
};

// Mock billing data
const mockBillingData = {
    billingAddress: '123 Drury Lane, London,\nGreater London, United\nKingdom, N1 ABC',
    companyName: 'Informa',
    phoneNumber: '-',
    purchaseOrderNumber: 'GBXX1234',
    taxNumber: '-',
};

const mockBillingDataComplete = {
    billingAddress: '456 Oxford Street, Manchester,\nGreater Manchester, United\nKingdom, M1 2AB',
    companyName: 'Tech Solutions Ltd',
    phoneNumber: '+44 20 1234 5678',
    purchaseOrderNumber: 'PO-2024-001',
    taxNumber: 'GB123456789',
};

const mockBillingDataMinimal = {
    billingAddress: '789 High Street, Birmingham,\nWest Midlands, United Kingdom',
    companyName: 'StartUp Inc',
    phoneNumber: '',
    purchaseOrderNumber: '',
    taxNumber: '',
};

// Default story
export const Default = {
    args: {
        billingData: mockBillingData,
    },
};

// Complete data
export const CompleteData = {
    args: {
        billingData: mockBillingDataComplete,
    },
};

// Minimal data
export const MinimalData = {
    args: {
        billingData: mockBillingDataMinimal,
    },
};

// Empty state
export const EmptyState = {
    args: {
        billingData: {
            billingAddress: '',
            companyName: '',
            phoneNumber: '',
            purchaseOrderNumber: '',
            taxNumber: '',
        },
    },
};

// With edit handler
export const WithEditHandler = {
    args: {
        billingData: mockBillingData,
    },
    render: (args) => {
        const handleEdit = () => {
            alert('Edit button clicked! This would open an edit form.');
        };

        return <BillingDetailsFilled {...args} onEdit={handleEdit} />;
    },
};
