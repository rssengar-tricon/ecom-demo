import ContentBlockList from './ContentBlockList';

const ContentBlock = ({ features = [], buttonLabel }) => {
    if (!features.length) return null; // Don't render if no features
    return (
        <div className='w-full bg-white py-12 md:py-[72px] px-4 md:px-12 lg:px-[94px] flex flex-col items-center'>
            <ContentBlockList features={features} buttonLabel={buttonLabel} />
        </div>
    );
};

export default ContentBlock;