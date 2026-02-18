import { useState } from 'react';

/**
 * Shared Tooltip Component
 * 
 * A reusable tooltip that appears on hover with consistent styling.
 * Matches the tooltip style used in BillingDetails/CountrySelect.
 * 
 * @param {ReactNode} children - The trigger element (e.g., help icon)
 * @param {string} content - The tooltip text content
 * @param {string} className - Additional custom classes for the wrapper
 * @param {string} position - Tooltip position: 'right' (default, tooltip extends left with arrow on right) or 'left' (tooltip extends right with arrow on left)
 */
const Tooltip = ({
    children,
    content,
    className = '',
    position = 'right',
}) => {
    const [showTooltip, setShowTooltip] = useState(false);

    // Position styles based on the position prop
    const getPositionStyles = () => {
        if (position === 'left') {
            // Tooltip extends to the right, arrow on left side
            return {
                containerClass: 'left-[-18px]',
                arrowClass: 'left-[20px]',
            };
        }
        // Default: tooltip extends to the left, arrow on right side
        return {
            containerClass: 'right-[-18px]',
            arrowClass: 'right-[20px]',
        };
    };

    const positionStyles = getPositionStyles();

    return (
        <div
            className={`relative flex items-center ${className}`}
            onMouseEnter={() => setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}
        >
            {children}

            {showTooltip && (
                <div
                    className={`absolute bottom-full mb-2 ${positionStyles.containerClass} w-[320px] p-[12px] bg-[#101828] text-white rounded-[8px] shadow-lg z-[100] pointer-events-none`}
                    style={{
                        fontFamily: 'Inter, sans-serif',
                        fontWeight: 600,
                        fontSize: '12px',
                        lineHeight: '18px',
                        letterSpacing: '0%'
                    }}
                >
                    {content}
                    {/* Triangle pointer */}
                    <div className={`absolute top-full ${positionStyles.arrowClass} w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-[#101828]`}></div>
                </div>
            )}
        </div>
    );
};

export default Tooltip;
