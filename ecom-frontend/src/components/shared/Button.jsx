
const Button = ({
    children,
    variant = 'primary',
    onClick,
    className = '',
    ...props
}) => {
    const baseStyles = "rounded-md py-2 text-xs font-medium transition-colors";

    // Define variant styles
    const variants = {
        primary: "bg-[#030407] text-white disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed disabled:hover:bg-gray-200",
        secondary: "bg-white border border-[#667085] text-gray-900 hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
    };

    const variantClasses = variants[variant] || variants.primary;

    return (
        <button
            onClick={onClick}
            className={`${baseStyles} ${variantClasses} ${className}`}
            {...props}
        >
            {children}
        </button>
    );
};

export default Button;
