import Accordion from '../../components/shared/Accordion';

export default {
    title: 'Shared/Accordion',
    component: Accordion,
    parameters: {
        layout: 'centered',
        backgrounds: {
            default: 'dark',
        }
    },
    tags: ['autodocs'],
};

export const DefaultMethods = {
    args: {
        id: 'acc-1',
        title: 'Section 1',
        children: <p>This is the content of the accordion.</p>,
        isOpen: false,
        onClick: () => { },
    },
};

export const Open = {
    args: {
        ...DefaultMethods.args,
        isOpen: true,
    },
};
