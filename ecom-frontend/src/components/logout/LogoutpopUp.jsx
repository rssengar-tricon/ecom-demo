import React, { useLayoutEffect } from 'react';

const LogoutpopUp = ({ isOpen, onConfirm, onCancel }) => {
    useLayoutEffect(() => {
        if (isOpen) {
            // Prevent body scrolling and interactions
            document.body.style.overflow = 'hidden';
            document.body.style.position = 'fixed';
            document.body.style.width = '100%';
            document.body.style.height = '100%';
            
            // Prevent touch actions on mobile
            document.body.style.touchAction = 'none';
            
            // Create event handler functions that we can properly remove later
            const preventWheel = (e) => {
                e.preventDefault();
                e.stopPropagation();
                return false;
            };
            
            const preventTouch = (e) => {
                e.preventDefault();
                e.stopPropagation();
                return false;
            };
            
            const preventKeys = (e) => {
                // Only allow Escape key
                if (e.key !== 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                }
            };
            
            // Add event listeners to prevent interactions
            document.addEventListener('wheel', preventWheel, { passive: false });
            document.addEventListener('touchmove', preventTouch, { passive: false });
            document.addEventListener('keydown', preventKeys);
            
            // Cleanup function to re-enable interactions when modal closes
            return () => {
                document.body.style.overflow = '';
                document.body.style.position = '';
                document.body.style.width = '';
                document.body.style.height = '';
                document.body.style.touchAction = '';
                
                // Remove the specific event listeners
                document.removeEventListener('wheel', preventWheel);
                document.removeEventListener('touchmove', preventTouch);
                document.removeEventListener('keydown', preventKeys);
            };
        } else {
            // Reset styles when modal is closed
            document.body.style.overflow = '';
            document.body.style.position = '';
            document.body.style.width = '';
            document.body.style.height = '';
            document.body.style.touchAction = '';
        }
    }, [isOpen]);

    // Handle backdrop click - prevent any action
    const handleBackdropClick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        // Don't close on backdrop click for better UX
        return false;
    };

    // Handle escape key
    useLayoutEffect(() => {
        const handleEscape = (e) => {
            if (e.key === 'Escape' && isOpen) {
                onCancel();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen, onCancel]);

    if (!isOpen) return null;

    return (
        <div 
            className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-black bg-opacity-50 backdrop-blur-sm pointer-events-auto"
            onClick={handleBackdropClick}
            onWheel={handleBackdropClick}
            onTouchMove={handleBackdropClick}
        >
            <div className="relative w-full max-w-[335px] md:max-w-[558px] mx-auto my-4 px-3 sm:px-4 pointer-events-none">
                <div 
                    className="relative flex flex-col bg-white border-0 outline-none focus:outline-none pointer-events-auto w-full max-w-full h-[344px] md:h-[252px] p-10 rounded-lg gap-5"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                        boxShadow: '0px 20px 24px -4px rgba(16, 24, 40, 0.08), 0px 8px 8px -4px rgba(16, 24, 40, 0.03)'
                    }}
                >
                    {/* Close Button */}
                    <button
                        onClick={onCancel}
                        type="button"
                        aria-label="Close"
                        className="absolute top-5 right-5 w-5 h-5 p-0 border-0 bg-transparent cursor-pointer flex items-center justify-center"
                    >
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M15 5L5 15M5 5L15 15" stroke="#667085" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                    </button>
                    
                    {/* Content Area (Title + Text) */}
                    <div className="flex-shrink-0">
                        <h3 className="font-noto text-lg font-semibold leading-[1.5] m-0 mb-[6px]" style={{ color: '#030407' }}>
                            Are you sure?
                        </h3>
                        <p className="font-noto text-base font-normal leading-[1.5] tracking-[0px] m-0" style={{ color: '#667085' }}>
                            You currently have items in your basket. Logging out will clear your basket and you'll need to reselect your passes when you return.
                        </p>
                    </div>
                    
                    {/* Footer */}
                    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-start gap-2 md:gap-2 flex-shrink-0">
                        <button
                            type="button"
                            onClick={onConfirm}
                            className="font-noto w-full md:w-[90px] h-12 px-5 rounded-md text-white font-bold text-sm leading-[1.5] tracking-[0px] flex items-center justify-center border-0 cursor-pointer outline-none"
                            style={{ background: '#030407' }}
                        >
                            Logout
                        </button>
                        <button
                            type="button"
                            onClick={onCancel}
                            className="font-noto w-full md:w-auto bg-transparent font-bold text-sm leading-[1.5] tracking-[0px] border-0 cursor-pointer outline-none px-0 h-12 flex items-center justify-center"
                            style={{ color: '#667085' }}
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LogoutpopUp;
