import { useState } from 'react';
import Accordion from '../shared/Accordion';

const FAQ = ({ heading, subheading, items = [] }) => {
    // State to track which accordion is open. null means none.
    const [openIndex, setOpenIndex] = useState(null);

    const dataToRender = items.length > 0 ? items : []; 

    if (dataToRender.length === 0) return null;

    const handleToggle = (index) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    return (
        <div className="bg-[#1F2937] min-h-screen w-full flex justify-center">
            <div className="w-full max-w-[1281px] m-0 px-6 py-10 md:p-[72px] flex flex-col gap-8 md:gap-[72px] items-center">
                <div className="text-center m-0">
                    <h2 className="text-3xl font-extrabold sm:text-4xl text-white mb-4">{heading || "Frequently asked questions"}</h2>
                    <p className="text-gray-400">{subheading || "Everything you need to know about passes and billing."}</p>
                </div>

                <div className="w-full max-w-3xl flex flex-col gap-[32px] text-left">
                    {dataToRender.map((item, index) => (
                        <Accordion
                            key={index}
                            id={`faq-${index}`}
                            title={item.question}
                            isOpen={openIndex === index}
                            onClick={() => handleToggle(index)}
                        >
                            <div>
                                <p className={item.listItems ? "mb-2" : ""}>{item.answer}</p>
                                {item.listItems && (
                                    <ul className="list-disc pl-5 space-y-1">
                                        {item.listItems.map((li, i) => (
                                            <li key={i}>{li}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </Accordion>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default FAQ;
