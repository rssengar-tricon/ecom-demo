import Button from '../../components/shared/Button';

export default {
    title: 'Shared/Button',
    component: Button,
    parameters: {
        layout: 'centered',
    },
    tags: ['autodocs'],
};

export const Primary = {
    args: {
        children: 'Primary Button',
        variant: 'primary',
    },
};

export const Secondary = {
    args: {
        children: 'Secondary Button',
        variant: 'secondary',
    },
};
