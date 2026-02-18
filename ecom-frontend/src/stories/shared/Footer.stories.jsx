import Footer from '../../components/shared/Footer';

export default {
    title: 'Shared/Footer',
    component: Footer,
    parameters: {
        layout: 'fullscreen',
    },
    tags: ['autodocs'],
};

export const Default = {};

export const Mobile = {
    parameters: {
        viewport: {
            defaultViewport: 'mobile1',
        },
    },
};
