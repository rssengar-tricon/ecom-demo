import PropTypes from 'prop-types';

const Input = ({
    label,
    name,
    type = 'text',
    placeholder,
    value,
    onChange,
    error,
    disabled,
    optional,
    className = '',
    ...props
}) => {
    return (
        <div className={`${className}`}>
            {label && (
                <label htmlFor={name} className="block font-noto font-medium text-[14px] text-[#667085] leading-[20px] mb-[10px]">
                    {label}
                    {optional && <span className="font-noto font-normal text-[12px] text-[#667085] leading-[16px] ml-1">(Optional)</span>}
                </label>
            )}
            <input
                id={name}
                name={name}
                type={type}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                disabled={disabled}
                className={`w-full px-3 h-[40px] border rounded-[6px] text-gray-700 focus:outline-none transition-colors
          ${error
                        ? 'border-red-500 focus:border-red-500'
                        : 'border-[#D0D5DD] focus:border-[#030407]'
                    }
          ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}
        `}
                {...props}
            />
            {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
        </div>
    );
};

Input.propTypes = {
    label: PropTypes.string,
    name: PropTypes.string.isRequired,
    type: PropTypes.string,
    placeholder: PropTypes.string,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    onChange: PropTypes.func,
    error: PropTypes.string,
    disabled: PropTypes.bool,
    optional: PropTypes.bool,
    className: PropTypes.string,
};

export default Input;
