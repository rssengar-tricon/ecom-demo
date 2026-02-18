import { useState } from 'react';
import featuredIcon from '../../assets/icons/content-block/featured-icon.svg';
// import ContentBlockModal from './ContentBlockModal';

const ContentBlockCard = ({ title, description, linkUrl, buttonLabel }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    const toggleExpand = (e) => {
        e.preventDefault();
        setIsExpanded(!isExpanded);
    };

    return (
        <div className="flex flex-col items-start p-0 mb-[40px]">
            <img src={featuredIcon} alt="Featured item" className="mb-[20px]" />

            <h3 
                className="text-xl font-semibold leading-tight mb-[8px] tracking-[0px]"
                style={{ 
                    color: 'var(--Neutral_grey-950, #030407)'
                }}
            >
                {title}
            </h3>

            <div 
                className={`mb-[20px] transition-[max-height] duration-100 ease-in-out overflow-hidden ${
                    isExpanded ? 'max-h-[1000px]' : 'max-h-[72px]'
                }`}
            >
                <p 
                    className={`text-base font-normal leading-normal break-words tracking-[0px] ${
                        isExpanded ? '' : 'line-clamp-3'
                    }`}
                    style={{ 
                        color: 'var(--Core-Colours-Text-Neutral_grey-TextNeutral_grey_base, rgba(102, 112, 133, 1))',
                        display: '-webkit-box',
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        WebkitLineClamp: isExpanded ? 'unset' : 3
                    }}
                >
                    {description}
                </p>
            </div>

            <button
                onClick={toggleExpand}
                className="font-semibold no-underline cursor-pointer bg-transparent border-none p-0 flex items-center gap-2"
                style={{ color: 'var(--Neutral_grey-950, #030407)' }}
            >
               <span>
                 {isExpanded ? 'Show less' : (buttonLabel || 'Learn More')}
               </span>
            </button>
        </div>
    );
};

export default ContentBlockCard;
