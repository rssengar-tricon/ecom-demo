import ContentBlock from '../../components/content-block/ContentBlock';
import ContentBlockCard from '../../components/content-block/ContentBlockCard';

export default {
    title: 'Components/ContentBlock',
    component: ContentBlock,
    argTypes: {
        features: { control: 'object' },

        title: { control: 'text' },
        description: { control: 'text' },
        linkUrl: { control: 'text' },
    },
};

const Template = ({ features = [], ...args }) => {
    const allFeatures = [...features];

    if (args.title) {
        allFeatures.push({
            id: 'dynamic-new',
            title: args.title,
            description: args.description || 'Description placeholder',
            linkUrl: args.linkUrl || '#',
        });
    }

    return <ContentBlock features={allFeatures} />;
};

const mockFeatures = [
    {
        id: 1,
        title: 'Share team inboxes',
        description: 'Whether you have a team of 2 or 200, our shared team inboxes keep everyone on the same page and in the loop.',
        linkUrl: '#',
    },
    {
        id: 2,
        title: 'Deliver instant answers',
        description: 'An all-in-one customer service platform that helps you balance everything your customers need to be happy.',
        linkUrl: '#',
    },
    {
        id: 3,
        title: 'Manage your team with reports',
        description: 'Measure what matters with easy-to-use reports. You can filter, export, and drilldown on the data in a couple clicks.',
        linkUrl: '#',
    },
];

export const Default = Template.bind({});
Default.args = {
    features: mockFeatures,
    title: '',
    description: '',
    linkUrl: '',
};

export const Card = (args) => (
    <div className="max-w-sm ml-10 mt-10">
        <ContentBlockCard {...args} />
    </div>
);
Card.argTypes = {
    features: { table: { disable: true } },
    title: { control: 'text', name: 'Title' },
    description: { control: 'text', name: 'Description' },
    linkUrl: { control: 'text', name: 'Link URL' },
};
Card.args = {
    id: '1',
    title: 'Share team inboxes',
    description: 'Whether you have a team of 2 or 200, our shared team inboxes keep everyone on the same page and in the loop.',
    linkUrl: '#',
};
