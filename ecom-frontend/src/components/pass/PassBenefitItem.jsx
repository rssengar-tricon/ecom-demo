import checkIcon from '../../assets/icons/check/check.svg';

const BenefitItem = ({ text }) => {
    return (
        <div className="flex items-start gap-2 text-gray-600">
            <img src={checkIcon} alt="check" className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <span 
                className="text-xs font-normal leading-[1.5] tracking-normal tabular-nums lining-nums align-bottom bg-repeat-x bg-bottom pb-[1px]"
                style={{
                    backgroundImage: 'linear-gradient(to right, #9ca3af 20%, transparent 20%)',
                    backgroundSize: '5px 1px'
                }}
            >
                {text}
            </span>
        </div>
    );
};

export default BenefitItem;
