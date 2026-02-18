import ContentBlockCard from './ContentBlockCard';

const ContentBlockList = ({ features = [], buttonLabel }) => {
    return (
        <div className="grid md:grid-cols-3 gap-8 w-full max-w-7xl mx-6 md:mx-12 lg:mx-[94px]">
            {features.map((feature, index) => (
                <ContentBlockCard
                    key={feature.id || index}
                    title={feature.title}
                    description={feature.description}
                    linkUrl={feature.linkUrl}
                    buttonLabel={buttonLabel}
                />
            ))}
        </div>
    );
};

export default ContentBlockList;
