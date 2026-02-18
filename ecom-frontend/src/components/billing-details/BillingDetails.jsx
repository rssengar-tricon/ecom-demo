import { useState } from 'react';
import YourDetails from './YourDetails';
import BillingAddressForm from './BillingAddressForm';
import { verifyAddress } from '../../features/loqate/ManualAddressVerifier';
import Button from '../shared/Button';
import cardIcon from '../../assets/icons/billing/card.svg';
import disabledCardIcon from '../../assets/icons/billing/disabledCard.svg';

const BillingDetails = ({ onContinueToPayment, initialData }) => {
    const [isAddressValid, setIsAddressValid] = useState(false);
    const [isYourDetailsValid, setIsYourDetailsValid] = useState(false);

    // Split initialData into address and yourDetails if possible, or just pass flat.
    // initialData likely has { ...address, ...details }

    // Format helpers if needed, but assuming flat structure works for initial state.
    const [addressData, setAddressData] = useState(initialData || {});
    const [yourDetailsData, setYourDetailsData] = useState(initialData || {});

    const [verificationErrors, setVerificationErrors] = useState({});
    const [isVerifying, setIsVerifying] = useState(false);
    const [generalError, setGeneralError] = useState(null);
    const [markPhoneTouched, setMarkPhoneTouched] = useState(false);

    const handleInteraction = () => {
        if (!markPhoneTouched) {
            setMarkPhoneTouched(true);
        }
    };

    const handleContinueToPayment = async () => {
        setGeneralError(null);
        setVerificationErrors({});

        // Merge yourDetails data with address data
        const completeData = {
            ...addressData,
            ...yourDetailsData
        };

        // If manual mode is active (implied if we are here and addressData is populated), validate.
        // We can check if addressData came from manual entry or search.
        // But the requirement is "when the user enters something manually".
        // LoqateService for search already ensures valid address selection.
        // So we validation is mostly for manual chunks.

        setIsVerifying(true);
        try {
            const apiKey = process.env.REACT_APP_LOQATE_API_KEY || "NF96-WY77-ZD85-UU58";
            const verificationResult = await verifyAddress(addressData, apiKey);

            if (!verificationResult.isValid) {
                // Use errors returned from the verifier (U-check or Diff logic)
                setVerificationErrors(verificationResult.errors || {});
                return;
            }

            // Call the parent callback with complete data
            if (onContinueToPayment) {
                onContinueToPayment(completeData);
            }
        } catch (error) {
            console.error("Address verification failed", error);
            // Fallback: allow continue? Or block?
            // Usually valid to block but let's warn.
            setGeneralError("Address verification failed. Please check your internet connection.");
        } finally {
            setIsVerifying(false);
        }
    };

    return (
        <div className="w-full">
            <h1 className="font-aleo font-semibold text-[26px] leading-[32px] text-[#182230] mb-[4px]">Billing details</h1>
            <p className="font-noto font-normal text-[14px] text-[#667085] leading-[24px] mb-[32px]">Choose your payment method to complete your purchase.</p>

            <div className="mb-8">
                <YourDetails
                    onDataChange={setYourDetailsData}
                    initialData={initialData}
                    onValidityChange={setIsYourDetailsValid}
                    addressData={addressData}
                    markPhoneTouched={markPhoneTouched}
                    onInteraction={handleInteraction}
                />
            </div>

            <div className="mb-4">
                <BillingAddressForm
                    onValidityChange={setIsAddressValid}
                    onAddressChange={setAddressData}
                    errors={verificationErrors}
                    onClearErrors={() => {
                        setVerificationErrors({});
                        setGeneralError(null);
                    }}
                    initialAddress={initialData}
                    onInteraction={handleInteraction}
                />
            </div>

            {generalError && (
                <div className="mb-4 text-red-500 text-sm font-noto">
                    {generalError}
                </div>
            )}

            <div className="flex justify-end pt-0">
                <Button
                    variant="primary"
                    className="w-full h-[48px] px-[20px] rounded-[6px] flex items-center justify-center gap-[6px] font-noto !font-bold !text-[14px] leading-[20px] bg-[#030407] text-white hover:bg-black disabled:!bg-[#EAECF0] disabled:!text-[#667085] disabled:opacity-100 disabled:cursor-not-allowed border-none"
                    disabled={!isAddressValid || !isYourDetailsValid || isVerifying}
                    onClick={handleContinueToPayment}
                >
                    <img
                        src={!isAddressValid || !isYourDetailsValid ? disabledCardIcon : cardIcon}
                        alt="Card"
                        className="w-5 h-5"
                    />
                    <span>Continue to payment</span>
                </Button>
            </div>
        </div>
    );
};

export default BillingDetails;
