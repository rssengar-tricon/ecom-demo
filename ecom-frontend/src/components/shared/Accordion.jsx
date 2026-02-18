
const Accordion = ({ title, children, isOpen, onClick, id }) => {
    return (
        <div
            className={`transition-all duration-300 ease-in-out ${isOpen
                ? 'bg-[#111827] rounded-[16px] p-[32px]'
                : 'py-6 px-[32px] rounded-[16px]'
                }`}
        >
            <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={id}
                className={`w-full flex items-center justify-between text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1F2937] rounded-lg ${isOpen ? 'mb-4' : ''}`}
                onClick={onClick}
            >
                <div className="flex items-center gap-4">
                    {/* Icon based on state */}
                    <span className="text-white text-xl font-light">
                        {isOpen ? (
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M5 12H19" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                <circle cx="12" cy="12" r="11" stroke="white" strokeWidth="1.5" />
                            </svg>
                        ) : (
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M12 5V19" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M5 12H19" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                <circle cx="12" cy="12" r="11" stroke="white" strokeWidth="1.5" />
                            </svg>
                        )}
                    </span>
                    <span className="text-lg font-medium text-white">{title}</span>
                </div>
            </button>
            <div
                id={id}
                className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                    }`}
            >
                <div className="pl-[40px] text-gray-300">
                    {children}
                </div>
            </div>
        </div>
    );
};

export default Accordion;
