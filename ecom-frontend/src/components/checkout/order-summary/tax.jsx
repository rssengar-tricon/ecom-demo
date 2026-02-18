import React from 'react';

const Tax = ({ label = 'Total [Tax]', value, taxRate }) => {
    // Construct label with tax percentage if taxRate is provided
    const displayLabel = (taxRate !== undefined && taxRate !== null)
        ? `Total [Tax] at ${Math.round(taxRate * 100)}%:`
        : 'Total [Tax]:';

    return (
        <div className="flex justify-between items-center text-[14px] text-[#667085] font-normal">
            <span>{displayLabel}</span>
            {value ? (
                <span className="font-normal text-[#667085]">{value}</span>
            ) : (
                <span className="text-[#667085] text-[14px]">
                    enter country or region to see tax 
                </span>
            )}
        </div>
    );
};

export default Tax;
