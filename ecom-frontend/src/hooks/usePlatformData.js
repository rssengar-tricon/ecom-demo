import { useContext } from 'react';
import EventContext from '../context/EventContext';

export const usePlatformData = () => {
    const context = useContext(EventContext);
    
    if (context === undefined) {
        throw new Error('usePlatformData must be used within an EventProvider');
    }
    
    return context;
};
