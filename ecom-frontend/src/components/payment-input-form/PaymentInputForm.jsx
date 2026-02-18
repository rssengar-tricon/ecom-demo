import { useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useStripe, useElements, CardNumberElement, CardExpiryElement, CardCvcElement } from '@stripe/react-stripe-js';
import Button from '../shared/Button';
import Checkbox from '../shared/Checkbox';
import Tooltip from '../shared/Tooltip';
import VisaIcon from "../../assets/icons/cards/Visa.svg";
import MastercardIcon from "../../assets/icons/cards/Mastercard.svg";
import AmexIcon from "../../assets/icons/cards/Amex.svg";
import DiscoverIcon from "../../assets/icons/cards/Discover.svg";
import DinersClubIcon from "../../assets/icons/cards/DinersClub.svg";
import JCBIcon from "../../assets/icons/cards/JCB.svg";
import UnionPayIcon from "../../assets/icons/cards/UnionPay.svg";
import CardIcon from '../../assets/icons/payment-input-form/card.svg';
import HelpIcon from '../../assets/icons/payment-input-form/Help icon.svg';
import BillingCardIcon from '../../assets/icons/billing/card.svg';
import SecureIcon from '../../assets/icons/header/checkout/secure.svg';
import DisabledSecureIcon from '../../assets/icons/header/checkout/disabledSecure.svg';
import disabledCard from '../../assets/icons/billing/disabledCard.svg';
import { PAYMENT_TEXTS } from '../../constants/payment-constants';

const PaymentInputForm = ({ clientSecret, onCreatePaymentIntent, onPaymentSuccess, onPaymentError, expanded, onToggle, totalAmount, currencyCode }) => {
  const { eventKey } = useParams();
  const stripe = useStripe();
  const elements = useElements();
  const nameInputRef = useRef(null);

  const [formData, setFormData] = useState({
    nameOnCard: '',
  });

  const [marketingPreferences, setMarketingPreferences] = useState({
    email: null,
    phone: null,
    sms: null
  });

  const handleMarketingChange = (type, value) => {
    setMarketingPreferences(prev => ({
      ...prev,
      [type]: value
    }));
  };

  const [stripeElementStatus, setStripeElementStatus] = useState({
    cardNumber: false,
    cardExpiry: false,
    cardCvc: false
  });

  const [showSecurityCodeInfo, setShowSecurityCodeInfo] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [errors, setErrors] = useState({});
  const [isProcessing, setIsProcessing] = useState(false);

  const cardIcons = [
    { src: VisaIcon, alt: 'Visa' },
    { src: DinersClubIcon, alt: 'Diners Club' },
    { src: AmexIcon, alt: 'American Express' },
    { src: UnionPayIcon, alt: 'UnionPay' },
    { src: MastercardIcon, alt: 'Mastercard' },
    { src: JCBIcon, alt: 'JCB' },
    { src: DiscoverIcon, alt: 'Discover' },
  ];

  const elementOptions = {
    hideIcon: false,
    disableLink: true,
    style: {
      base: {
        fontSize: '16px',
        fontWeight: '400',
        color: '#424770',
        fontFamily: 'Nano Sans, sans-serif',
        '::placeholder': {
          color: '#aab7c4',
        },
      },
      invalid: {
        color: '#fa755a',
      },
    },
  };

  const appearance = {
    theme: 'stripe',
    variables: {
      colorPrimary: '#667085',
      spacingUnit: '4px',
      borderRadius: '6px',
      fontFamily: 'Nano Sans, sans-serif',
      fontWeightNormal: '400',
    },
    rules: {
      '.CardNumberElement': {
        paddingRight: '40px',
      },
    },
  };

  const handleNameChange = (e) => {
    const { value } = e.target;
    setFormData(prev => ({
      ...prev,
      nameOnCard: value,
    }));
    // Clear error when user starts typing
    if (errors.nameOnCard) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.nameOnCard;
        return newErrors;
      });
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.nameOnCard.trim()) {
      newErrors.nameOnCard = 'Name on card is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePayNow = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    if (!validateForm()) {
      return;
    }

    setIsProcessing(true);
    setErrors(prev => ({ ...prev, card: null }));

    try {
      let secret = clientSecret;

      // If no client secret is provided, try to create one
      if (!secret && onCreatePaymentIntent) {
        try {
          const result = await onCreatePaymentIntent();
          if (result && result.clientSecret) {
            secret = result.clientSecret;
          } else {
            throw new Error('Failed to create payment session');
          }
        } catch (creationError) {
          console.error('Payment intent creation failed:', creationError);
          setErrors(prev => ({
            ...prev,
            card: creationError.message || 'Failed to initialize payment',
          }));
          setIsProcessing(false);
          if (onPaymentError) {
            onPaymentError(creationError.message || 'Failed to initialize payment');
          }
          return;
        }
      }

      if (!secret) {
        setErrors(prev => ({
          ...prev,
          card: 'Missing payment configuration',
        }));
        setIsProcessing(false);
        return;
      }

      const cardNumberElement = elements.getElement(CardNumberElement);

      const { error, paymentIntent } = await stripe.confirmCardPayment(secret, {
        payment_method: {
          card: cardNumberElement,
          billing_details: {
            name: formData.nameOnCard,
          },
        },
      });

      if (error) {
        console.error('Payment error:', error);
        setErrors(prev => ({
          ...prev,
          card: error.message || 'Payment failed',
        }));
        if (onPaymentError) {
          onPaymentError(error);
        }
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        // console.log('Payment succeeded:', paymentIntent);
        if (onPaymentSuccess) {
          onPaymentSuccess(paymentIntent);
        }
      } else if (paymentIntent && paymentIntent.status === 'requires_capture') {
        // Handle manual capture success state
        // console.log('Payment authorized (requires capture):', paymentIntent);
        if (onPaymentSuccess) {
          onPaymentSuccess(paymentIntent);
        }
      } else {
        console.warn('Payment status:', paymentIntent?.status);
        // Treat unknown status as potentially successful if no error? 
        // Or better to be safe, probably should handle specific statuses.
        // For now, since we added 'manual' capture, 'requires_capture' is the success state.
      }
    } catch (err) {
      console.error('Payment processing exception:', err);
      setErrors(prev => ({
        ...prev,
        card: err.message || 'Payment processing failed',
      }));
      if (onPaymentError) {
        onPaymentError(err);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const isFormValid =
    formData.nameOnCard.trim() &&
    agreedToTerms &&
    !isProcessing &&
    stripe &&
    elements &&
    stripeElementStatus.cardNumber &&
    stripeElementStatus.cardExpiry &&
    stripeElementStatus.cardCvc;
  // marketingPreferences.email !== null &&
  // marketingPreferences.phone !== null &&
  // marketingPreferences.sms !== null;

  return (
    <>
      {/* Credit Card Section */}
      <div
        className={`w-[588px] max-[576px]:w-full max-[576px]:max-w-[350px] max-[576px]:mx-auto rounded-[6px] p-[20px] flex flex-col gap-[20px] bg-white transition-all duration-200 ${!expanded ? 'cursor-pointer hover:border-gray-400' : ''}`}
        style={{ border: '1px solid #D0D5DD', borderColor: expanded ? '#030407' : '#D0D5DD' }}
        onClick={() => {
          if (!expanded && onToggle) {
            onToggle();
          }
        }}
      >
        <div className="flex items-start justify-between h-[40px] max-[576px]:h-auto">
          <div className="max-[576px]:w-full">
            <div className="flex justify-between items-start w-full">
              <h3 className="font-noto font-bold text-[14px] leading-[20px] text-[#030407] m-0 p-0">Credit or debit card</h3>
              {/* Mobile Icon */}
              <img
                src={CardIcon}
                alt="Card"
                className="hidden max-[576px]:block w-[20px] h-[20px] object-contain brightness-0"
              />
            </div>

            <p
              className="font-normal text-[12px] leading-[18px] text-[#667085] m-0 p-0 max-[576px]:mt-1 max-[576px]:mb-[16px]"
              style={{ fontFamily: 'Nano Sans, sans-serif' }}
            >
              <span className="max-[576px]:hidden">pay with your card</span>
              <span className="hidden max-[576px]:inline">pay with your Visa, Mastercard, or American Express</span>
            </p>
          </div>

          {/* Card Icons - Desktop */}
          <div className={`flex gap-2 max-[576px]:hidden transition-opacity duration-200`}>
            {cardIcons.map((icon, index) => (
              <img
                key={index}
                src={icon.src}
                alt={icon.alt}
                className="w-[23px] h-[16px] object-contain"
              />
            ))}
          </div>
        </div>

        {expanded && (
          <>
            <hr className="border-t-[1px] border-[#D0D5DD] m-0" />

            <div className="flex flex-col gap-[12px]">
              {/* Name on Card */}
              <div className="">
                <label htmlFor="nameOnCard" className="block text-sm font-medium mb-2" style={{ color: '#667085' }}>
                  Name on card
                </label>
                <input
                  id="nameOnCard"
                  ref={nameInputRef}
                  type="text"
                  name="nameOnCard"
                  value={formData.nameOnCard}
                  onChange={handleNameChange}
                  placeholder="S Smith"
                  className={`w-full px-4 h-[40px] border rounded-[6px] focus:outline-none focus:border-[#030407] ${errors.nameOnCard ? 'border-red-500' : 'border-[#D0D5DD]'
                    }`}
                  style={{ fontFamily: 'Nano Sans, sans-serif', fontWeight: '400' }}
                />
                {errors.nameOnCard && (
                  <p className="text-red-500 text-sm mt-1">{errors.nameOnCard}</p>
                )}
              </div>

              {/* Card Number - Stripe Element */}
              <div className="">
                <label htmlFor="cardNumber" className="block text-sm font-medium mb-2" style={{ color: '#667085' }}>
                  Card number
                </label>
                <div className="border rounded-[6px] border-[#D0D5DD] bg-white gap-2 pr-2" style={{ minHeight: '40px', display: 'flex', alignItems: 'center' }}>
                  <div style={{ flex: 1, padding: '10px 16px' }}>
                    <CardNumberElement
                      id="cardNumber"
                      options={elementOptions}
                      appearance={appearance}
                      onChange={(e) => setStripeElementStatus(prev => ({ ...prev, cardNumber: e.complete }))}
                    />
                  </div>
                  {/* Mobile Card Icons inside Input */}
                  <div className="hidden max-[576px]:flex items-center gap-1">
                    <img src={AmexIcon} alt="Amex" className="w-[23px] h-[15px] object-contain" />
                    <img src={VisaIcon} alt="Visa" className="w-[23px] h-[15px] object-contain" />
                    <img src={MastercardIcon} alt="Mastercard" className="w-[23px] h-[15px] object-contain" />
                  </div>
                </div>
                {errors.cardNumber && (
                  <p className="text-red-500 text-sm mt-1">{errors.cardNumber}</p>
                )}
              </div>

              {/* Expiry Date and Security Code - Stripe Elements */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="expiryDate" className="block text-sm font-medium mb-2" style={{ color: '#667085' }}>
                    Expiry date
                  </label>
                  <div className="border rounded-[6px] border-[#D0D5DD] bg-white" style={{ minHeight: '40px', display: 'flex', alignItems: 'center' }}>
                    <div style={{ width: '100%', padding: '10px 16px' }}>
                      <CardExpiryElement
                        id="expiryDate"
                        options={elementOptions}
                        onChange={(e) => setStripeElementStatus(prev => ({ ...prev, cardExpiry: e.complete }))}
                      />
                    </div>
                  </div>
                  {errors.expiryDate && (
                    <p className="text-red-500 text-sm mt-1">{errors.expiryDate}</p>
                  )}
                </div>

                <div className="relative">
                  <label htmlFor="securityCode" className="block text-sm font-medium mb-2" style={{ color: '#667085' }}>
                    Security code
                  </label>
                  <div className="relative">
                    <div className="border rounded-[6px] border-[#D0D5DD] bg-white" style={{ minHeight: '40px', display: 'flex', alignItems: 'center' }}>
                      <div style={{ width: '100%', padding: '10px 16px' }}>
                        <CardCvcElement
                          id="securityCode"
                          options={elementOptions}
                          onChange={(e) => setStripeElementStatus(prev => ({ ...prev, cardCvc: e.complete }))}
                        />
                      </div>
                    </div>
                    {/* Icons inside input field */}
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                      <img
                        src={CardIcon}
                        alt="Card"
                        className="w-5 h-5"
                      />
                      <Tooltip content={PAYMENT_TEXTS.CARD.CVV_TOOLTIP}>
                        <img
                          src={HelpIcon}
                          alt="Help"
                          className="w-5 h-5 cursor-pointer"
                        />
                      </Tooltip>
                    </div>
                  </div>
                  {errors.securityCode && (
                    <p className="text-red-500 text-sm mt-1">{errors.securityCode}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Terms & Conditions */}
            <div className="">
              <div className="flex items-center gap-2 mb-[12px]">
                <h4 className="font-noto font-semibold text-[12px] leading-[18px] text-[#030407] m-0">{PAYMENT_TEXTS.TERMS.HEADING}</h4>
                <Tooltip content={PAYMENT_TEXTS.TERMS.TOOLTIP} position="left">
                  <img
                    src={HelpIcon}
                    alt="Help"
                    className="w-4 h-4 cursor-pointer"
                  />
                </Tooltip>
              </div>
              <Checkbox
                checked={agreedToTerms}
                onChange={setAgreedToTerms}
                label={
                  <span className="font-noto font-[500] text-[12px] leading-[18px] text-[#475467] !cursor-default">
                    {PAYMENT_TEXTS.TERMS.AGREEMENT_PRE}
                    <a
                      href="https://www.informa.com/generic-content/terms--conditions/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#475467] underline hover:text-gray-900 cursor-pointer font-noto font-[500] text-[12px] leading-[18px]"
                    >
                      {PAYMENT_TEXTS.TERMS.TERMS_LINK}
                    </a>
                    {PAYMENT_TEXTS.TERMS.AND}
                    <a
                      href="https://privacy.informa.com/policies/en/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#475467] underline hover:text-gray-900 cursor-pointer font-noto font-[500] text-[12px] leading-[18px]"
                    >
                      {PAYMENT_TEXTS.TERMS.PRIVACY_LINK}
                    </a>
                    {PAYMENT_TEXTS.TERMS.COMMA_AND}
                    <a
                      href={`/${eventKey}/event-privacy-policy`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#475467] underline hover:text-gray-900 cursor-pointer font-noto font-[500] text-[12px] leading-[18px]"
                    >
                      {PAYMENT_TEXTS.TERMS.EVENT_PRIVACY_LINK}
                    </a>
                  </span>
                }
                id="terms-checkbox"
              />
            </div>

            {/* Sponsors and Exhibitors - COMMENTED OUT
            <div className="">
              <h4 className="font-noto font-semibold text-[12px] leading-[18px] text-[#030407] mb-[6px]">{PAYMENT_TEXTS.SPONSORS.HEADING}</h4>
              <p className="w-[548px] max-[576px]:w-full h-auto max-[576px]:h-auto font-noto font-normal text-[12px] leading-[18px] text-[#667085] mb-[16px]">
                {PAYMENT_TEXTS.SPONSORS.TEXT}<a href="#" className="underline text-[#667085] hover:text-gray-700">{PAYMENT_TEXTS.SPONSORS.LINK_TEXT}</a>{PAYMENT_TEXTS.SPONSORS.TEXT_POST}
              </p>

              <div className="flex flex-col gap-[12px] font-noto">
                
                <div className="flex items-center h-[18px]">
                  <span className="w-16 font-noto font-medium text-[12px] leading-[18px] text-[#182230]">{PAYMENT_TEXTS.MARKETING.EMAIL}</span>
                  <div className="flex items-center gap-6">
                    <label className="flex items-center gap-2 cursor-pointer group h-[18px]">
                      <div className={`w-[16px] h-[16px] rounded-full flex items-center justify-center transition-colors ${marketingPreferences.email === true ? 'bg-[#030407]' : 'border border-gray-300 group-hover:border-gray-400'}`}>
                        {marketingPreferences.email === true && <div className="w-[6px] h-[6px] rounded-full bg-[#FFFFFF]" />}
                      </div>
                      <input type="radio" name="email" className="hidden" onChange={() => handleMarketingChange('email', true)} checked={marketingPreferences.email === true} />
                      <span className="font-noto text-[12px] leading-[18px] text-[#475467]">Yes</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer group h-[18px]">
                      <div className={`w-[16px] h-[16px] rounded-full flex items-center justify-center transition-colors ${marketingPreferences.email === false ? 'bg-[#030407]' : 'border border-gray-300 group-hover:border-gray-400'}`}>
                        {marketingPreferences.email === false && <div className="w-[6px] h-[6px] rounded-full bg-[#FFFFFF]" />}
                      </div>
                      <input type="radio" name="email" className="hidden" onChange={() => handleMarketingChange('email', false)} checked={marketingPreferences.email === false} />
                      <span className="font-noto text-[12px] leading-[18px] text-[#475467]">No</span>
                    </label>
                  </div>
                </div>

                
                <div className="flex items-center h-[18px]">
                  <span className="w-16 font-noto font-medium text-[12px] leading-[18px] text-[#182230]">{PAYMENT_TEXTS.MARKETING.PHONE}</span>
                  <div className="flex items-center gap-6">
                    <label className="flex items-center gap-2 cursor-pointer group h-[18px]">
                      <div className={`w-[16px] h-[16px] rounded-full flex items-center justify-center transition-colors ${marketingPreferences.phone === true ? 'bg-[#030407]' : 'border border-gray-300 group-hover:border-gray-400'}`}>
                        {marketingPreferences.phone === true && <div className="w-[6px] h-[6px] rounded-full bg-[#FFFFFF]" />}
                      </div>
                      <input type="radio" name="phone" className="hidden" onChange={() => handleMarketingChange('phone', true)} checked={marketingPreferences.phone === true} />
                      <span className="font-noto text-[12px] leading-[18px] text-[#475467]">Yes</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer group h-[18px]">
                      <div className={`w-[16px] h-[16px] rounded-full flex items-center justify-center transition-colors ${marketingPreferences.phone === false ? 'bg-[#030407]' : 'border border-gray-300 group-hover:border-gray-400'}`}>
                        {marketingPreferences.phone === false && <div className="w-[6px] h-[6px] rounded-full bg-[#FFFFFF]" />}
                      </div>
                      <input type="radio" name="phone" className="hidden" onChange={() => handleMarketingChange('phone', false)} checked={marketingPreferences.phone === false} />
                      <span className="font-noto text-[12px] leading-[18px] text-[#475467]">No</span>
                    </label>
                  </div>
                </div>

                
                <div className="flex items-center h-[18px]">
                  <span className="w-16 font-noto font-medium text-[12px] leading-[18px] text-[#182230]">{PAYMENT_TEXTS.MARKETING.SMS}</span>
                  <div className="flex items-center gap-6">
                    <label className="flex items-center gap-2 cursor-pointer group h-[18px]">
                      <div className={`w-[16px] h-[16px] rounded-full flex items-center justify-center transition-colors ${marketingPreferences.sms === true ? 'bg-[#030407]' : 'border border-gray-300 group-hover:border-gray-400'}`}>
                        {marketingPreferences.sms === true && <div className="w-[6px] h-[6px] rounded-full bg-[#FFFFFF]" />}
                      </div>
                      <input type="radio" name="sms" className="hidden" onChange={() => handleMarketingChange('sms', true)} checked={marketingPreferences.sms === true} />
                      <span className="font-noto text-[12px] leading-[18px] text-[#475467]">Yes</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer group h-[18px]">
                      <div className={`w-[16px] h-[16px] rounded-full flex items-center justify-center transition-colors ${marketingPreferences.sms === false ? 'bg-[#030407]' : 'border border-gray-300 group-hover:border-gray-400'}`}>
                        {marketingPreferences.sms === false && <div className="w-[6px] h-[6px] rounded-full bg-[#FFFFFF]" />}
                      </div>
                      <input type="radio" name="sms" className="hidden" onChange={() => handleMarketingChange('sms', false)} checked={marketingPreferences.sms === false} />
                      <span className="font-noto text-[12px] leading-[18px] text-[#475467]">No</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
            */}

            {/* Info Message - Only shown when Pay button is enabled */}
            {isFormValid && (
              <div className="w-[548px] max-[576px]:w-full h-[42px] max-[576px]:h-auto rounded-[8px] bg-[#F9FAFB] p-[12px] flex items-center justify-center gap-[24px]">
                <p className="w-[524px] max-[576px]:w-full h-[18px] max-[576px]:h-auto font-noto font-normal text-[12px] leading-[18px] text-[#667085] text-center m-0 p-0">
                  {PAYMENT_TEXTS.CARD.TEMP_HOLD_MESSAGE}
                </p>
              </div>
            )}

            {/* Pay Now Button */}
            <Button
              variant="primary"
              onClick={handlePayNow}
              disabled={!isFormValid || isProcessing}
              className="w-full h-[48px] px-[20px] rounded-[6px] flex items-center justify-center gap-[6px] font-noto !font-bold !text-[14px] leading-[20px] disabled:bg-[#EAECF0] disabled:!text-[#667085] disabled:opacity-100 disabled:cursor-not-allowed bg-[#030407] text-white hover:bg-black"
            >
              <img
                src={(!isFormValid || isProcessing) ? DisabledSecureIcon : SecureIcon}
                alt="Secure"
                className={`w-[20px] h-[20px] ${(!isFormValid || isProcessing) ? '' : 'brightness-0 invert'}`}
              />
              {/* <span>{isProcessing ? 'Processing...' : 'Pay now'}</span> */}
              {/* Desktop: Show only "Pay now" */}
              <span className="hidden min-[576px]:inline">
                {isProcessing ? 'Processing...' : 'Pay now'}
              </span>
              {/* Mobile: Show "Pay now (amount)" */}
              <span className="inline min-[576px]:hidden">
                {isProcessing ? 'Processing...' : `Pay now${totalAmount && currencyCode ? ` (${new Intl.NumberFormat('en-US', { style: 'currency', currency: currencyCode }).format(totalAmount)})` : ''}`}
              </span>
            </Button>

            {
              errors.card && (
                <p className="text-red-500 text-sm mt-4 text-center">{errors.card}</p>
              )
            }
          </>
        )}
      </div>
    </>
  );
};
export default PaymentInputForm;
