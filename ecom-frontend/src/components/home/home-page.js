import { useState, useContext, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useToast } from '../shared/ToastContext';
import * as api from '../../core/api';
import { PRODUCT_PROJECTIONS, PRODUCTS_BY_ID } from '../../constants/api';
import Loader from '../shared/Loader';
import Platform from '../header/Platform';
import RateCardList from '../rate-selector/RateCardList';
import DiscountBanner from '../banner/DiscountBanner';
import PromoBanner from '../banner/PromoBanner';
import ContentBlock from '../content-block/ContentBlock';
import { usePlatformData } from '../../hooks/usePlatformData';
import { formatDateRange as formatDateRangeUtil } from '../../util/dateUtil';
import FAQ from '../faq/FAQ';
import ProductPassList from './ProductPassList';
import PassTypes from '../pass-types/PassTypes';
import PassConfigurationModal from '../pass-types/PassConfigurationModal';
import GroupDiscount from '../discount/GroupDiscount';
import DiscountInfo from '../discount/DiscountInfo';
import { cartService } from '../../services/cartService';
import { generateAssociationKey } from '../../util/keyUtil';
import config from '../../config';
import AppContext from '../../appContext';
import { SHARE_SUCCESS_MESSAGES } from '../../constants/shareBasketConstants';
import NotFound from '../shared/NotFound';
import './home-page.css';

function HomePage() {
  const { showSuccess } = useToast();
  // Get eventData (including discountBanner) and customerGroups from EventContext
  const { eventData: globalEventData, customerGroups, loading: globalLoading } = useContext(require('../../context/EventContext').default);
  // Rate selection state
  const [selectedRateId, setSelectedRateId] = useState(null);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const { eventKey } = useParams();
  const [context] = useContext(AppContext);
  const [selectedPass, setSelectedPass] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedAddOns, setSelectedAddOns] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [features, setFeatures] = useState([]);
  const [faqData, setFaqData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Extract raw options from selected pass (pass-options)
  // Now array-based to support multi-select
  const [selectedOptions, setSelectedOptions] = useState([]);

  // Set first rate as default when customerGroups change
  useEffect(() => {
    if (customerGroups && customerGroups.length && !selectedRateId) {
      // Find first active group
      const activeGroup = customerGroups.find(group => {
        const fields = group.custom?.fields;
        if (fields?.delegateRateToggle !== 'enable') return false;

        const now = new Date();
        const validFrom = fields?.delegateRateValidFrom ? new Date(fields.delegateRateValidFrom) : null;
        const validUntil = fields?.delegateRateValidUntil ? new Date(fields.delegateRateValidUntil) : null;

        if (validFrom && now < validFrom) return false;
        if (validUntil && now > validUntil) return false;

        return true;
      });

      if (activeGroup) {
        setSelectedRateId(activeGroup.id);
      }
    }
  }, [customerGroups]);

  // Fetch products logic
  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await api.get(PRODUCT_PROJECTIONS, {
        limit: '50',
        expand: 'masterVariant.prices[*].discounted.discount',
      });

      if (!res.ok) throw new Error(`Failed to fetch products: ${res.status}`);
      const response = await res.json();

      if (response.results) {
        const productsWithAddOns = await Promise.all(
          response.results.map(async (product) => {
            const addOns = await fetchAddOns(product);
            return { ...product, addOns };
          })
        );
        const eventPasses = productsWithAddOns.filter(p =>
          p.masterVariant.attributes.some(a => a.name === 'pass-benefits' || a.name === 'pass-validity-start-date')
        );
        setProducts(eventPasses);
      }
      setProductsLoading(false);
    } catch (error) {
      console.error('Error fetching products:', error);
      setProductsLoading(false);
    }
  };

  const fetchAddOns = async (product) => {
    const relatedAddOns = getAttribute(product, 'related-addons');
    if (!relatedAddOns || relatedAddOns.length === 0) return [];

    try {
      const addOnPromises = relatedAddOns.map(async (ref) => {
        const res = await api.get(PRODUCTS_BY_ID(ref.id));
        if (!res.ok) throw new Error(`Failed to fetch add-on ${ref.id}: ${res.status}`);
        return await res.json();
      });
      return await Promise.all(addOnPromises);
    } catch (error) {
      console.error('Error fetching add-ons:', error);
      return [];
    }
  };

  // Helpers
  const getAttribute = (product, attributeName) => {
    if (!product || !product.masterVariant || !product.masterVariant.attributes) return null;
    const attr = product.masterVariant.attributes.find(a => a.name === attributeName);
    return attr?.value || null;
  };

  const formatDateRange = (product) => {
    if (!product) return '';
    const startDate = getAttribute(product, 'pass-validity-start-date');
    const endDate = getAttribute(product, 'pass-validity-end-date');
    return formatDateRangeUtil(startDate, endDate) || '';
  };

  const getRawOptions = () => {
    if (!selectedPass) return [];
    const attributes = selectedPass.masterVariant?.attributes || [];
    const eventSessionsAttr = attributes.find(a => a.name === 'pass-options');
    return eventSessionsAttr?.value || [];
  };

  const getIsMultiOption = () => {
    if (!selectedPass) return false;
    const attributes = selectedPass.masterVariant?.attributes || [];
    const isMultiOptionAttr = attributes.find(a => a.name === 'is-multi-option');
    return isMultiOptionAttr?.value || false;
  };

  const getGroupDiscountData = () => {
    return globalEventData?.groupDiscount || {};
  };

  const getDiscountBlocksData = () => {
    return globalEventData?.discountBlocks || [];
  };

  // Get toggle values from selected delegate rate
  const getSelectedDelegateRateToggles = () => {
    if (!selectedRateId || !customerGroups) {
      return { showAddOns: true, showOptions: true }; // default to showing both
    }

    const selectedGroup = customerGroups.find(g => g.id === selectedRateId);
    if (!selectedGroup) {
      return { showAddOns: true, showOptions: true };
    }

    const fields = selectedGroup.custom?.fields || {};
    return {
      showAddOns: fields.addOnsToggle === 'enable',
      showOptions: fields.optionsToggle === 'enable'
    };
  };

  // Handlers
  const handlePassSelection = (pass) => {
    setSelectedPass(pass);
    setQuantity(1);
    setSelectedAddOns({});
    setSelectedOptions([]);

    const attributes = pass.masterVariant?.attributes || [];
    const eventSessionsAttr = attributes.find(a => a.name === 'pass-options');
    const isMultiOption = attributes.find(a => a.name === 'is-multi-option')?.value || false;

    // For radio mode, pre-select first option; for checkbox mode, leave empty
    if (!isMultiOption && eventSessionsAttr?.value && eventSessionsAttr.value.length > 0) {
      setSelectedOptions(['session-0']);
    }

    if (window.innerWidth < 1024) {
      setIsModalOpen(true);
    }
  };

  const handleAddOnSelection = (addOnId, isSelected) => {
    setSelectedAddOns(prev => ({
      ...prev,
      [addOnId]: isSelected
    }));
  };

  const handleAddToBasket = async (selection) => {
    if (!selectedPass) return;

    try {
      const addOnsToAdd = selection?.addOns || [];
      let priceObject = null;
      if (selectedPass.masterVariant?.prices?.some(p => p.customerGroup) && selectedRateId) {
        priceObject = selectedPass.masterVariant.prices?.find(
          p => p.customerGroup && p.customerGroup.id === selectedRateId
        );
      }
      if (!priceObject) {
        priceObject = selectedPass.masterVariant?.prices?.[0];
      }

      const basePrice = priceObject?.discounted?.value?.centAmount || priceObject?.value?.centAmount || 0;
      const currencyCode = priceObject?.value?.currencyCode || 'USD';

      const optionPayload = selection?.options; // Now an array of selected options
      // Build option names for association key and custom field
      const optionNames = Array.isArray(optionPayload)
        ? optionPayload.map(opt => opt?.name || opt).filter(Boolean)
        : (selection?.option?.name ? [selection.option.name] : []);

      // For association key, use first option name or selectedOptions
      const optionValue = optionNames.length > 0 ? optionNames[0] : (selectedOptions.length > 0 ? selectedOptions[0] : null);

      // Calculate delegate rate title first (needed for association key)
      let delegateRateTitle = '';
      if (selectedRateId && Array.isArray(customerGroups)) {
        const selectedGroup = customerGroups.find(g => g.id === selectedRateId);
        if (selectedGroup) {
          delegateRateTitle = typeof selectedGroup.name === 'object' ? selectedGroup.name[config.locale] : selectedGroup.name;
        }
      }

      const associationKey = generateAssociationKey(
        selectedPass.key,
        addOnsToAdd.map(addon => addon.key),
        optionNames,
        delegateRateTitle
      );

      const typeId = process.env.REACT_APP_LINE_ITEM_TYPE_ID;
      if (!typeId) {
        console.error('Missing REACT_APP_LINE_ITEM_TYPE_ID in environment variables');
        return;
      }

      const itemsToBatch = [];

      const mainPassCustom = {
        type: { typeId: 'type', id: typeId },
        fields: {
          'association-key': associationKey,
          'delegate-rate': delegateRateTitle
        }
      };

      // Store selected options as array in custom field
      if (optionNames.length > 0) {
        mainPassCustom.fields['selected-options-list'] = optionNames;
      }

      const mainPassExternalPrice = {
        centAmount: basePrice,
        currencyCode: currencyCode
      };

      itemsToBatch.push({
        productId: selectedPass.id,
        variantId: selectedPass.masterVariant.id,
        custom: mainPassCustom,
        quantity: quantity,
        externalPrice: mainPassExternalPrice
      });

      for (const addOn of addOnsToAdd) {
        const addOnPriceObj = addOn.masterData?.current?.masterVariant?.prices?.[0] ||
          addOn.masterData?.staged?.masterVariant?.prices?.[0] ||
          addOn.prices?.[0] ||
          addOn.price;

        const addOnCentAmount = addOnPriceObj?.discounted?.value?.centAmount ||
          addOnPriceObj?.value?.centAmount || 0;
        const addOnCurrency = addOnPriceObj?.value?.currencyCode || currencyCode;

        const addOnExternalPrice = {
          centAmount: addOnCentAmount,
          currencyCode: addOnCurrency
        };

        const addOnCustom = {
          type: { typeId: 'type', id: typeId },
          fields: {
            'association-key': associationKey,
            'delegate-rate': delegateRateTitle
          }
        };

        let addOnVariantId = 1;
        if (addOn.masterData?.current?.masterVariant?.id) {
          addOnVariantId = addOn.masterData.current.masterVariant.id;
        } else if (addOn.masterData?.staged?.masterVariant?.id) {
          addOnVariantId = addOn.masterData.staged.masterVariant.id;
        }

        itemsToBatch.push({
          productId: addOn.id,
          variantId: addOnVariantId,
          custom: addOnCustom,
          quantity: quantity,
          externalPrice: addOnExternalPrice
        });
      }

      await cartService.addItemsToCart(itemsToBatch);

      // Show success toast with product name
      const productName = selectedPass.name?.[config.locale] || selectedPass.name?.['en-US'] || 'Item';
      showSuccess(
        SHARE_SUCCESS_MESSAGES.ITEM_ADDED_TITLE,
        SHARE_SUCCESS_MESSAGES.ITEM_ADDED_MESSAGE(productName)
      );

      // Close modal if open
      setIsModalOpen(false);

    } catch (error) {
      console.error('Error adding to cart:', error);
    }
  };

  // Render Full Page Loader Logic
  if (globalLoading || productsLoading) {
    return (
      <div className="w-full flex items-center justify-center" style={{ minHeight: 'calc(100vh - 160px)' }}>
        <Loader text="Loading..." fullScreen={true} />
      </div>
    );
  }

  return (
    <>
      <Platform eventData={globalEventData} loading={globalLoading} />
      {globalEventData?.promoBanner && (
        <PromoBanner text={globalEventData.promoBanner.description} />
      )}
      <DiscountBanner discountData={globalEventData?.discountBanner} />
      {/* Rate Card Selector Section */}
      <div
        className="w-full flex flex-col items-center"
        style={{ marginTop: window.innerWidth < 768 ? '8px' : '48px', marginBottom: window.innerWidth < 768 ? '16px' : '0px' }}
      >
        <div className="w-full max-w-[1240px] mx-auto flex flex-col items-start" style={{ paddingLeft: 0, paddingRight: 0 }}>
          <h2 className="hidden md:block font-semibold" style={{ fontSize: '22px', lineHeight: '28px', marginBottom: '32px', marginTop: 0, textAlign: 'left', width: '100%' }}>
            Delegate rate options
          </h2>
          <RateCardList
            rates={
              (customerGroups || [])
                .filter(group => {
                  const fields = group.custom?.fields;
                  // 1. Check Toggle
                  if (fields?.delegateRateToggle !== 'enable') return false;

                  // 2. Check Dates (UTC)
                  const now = new Date();
                  const validFrom = fields?.delegateRateValidFrom ? new Date(fields.delegateRateValidFrom) : null;
                  const validUntil = fields?.delegateRateValidUntil ? new Date(fields.delegateRateValidUntil) : null;

                  if (validFrom && now < validFrom) return false;
                  if (validUntil && now > validUntil) return false;

                  return true;
                })
                .map(group => {
                  const intro = group.custom?.fields?.['description-intro'];
                  const desc = group.custom?.fields?.['description-text'] || '';
                  return {
                    id: group.id,
                    title: group.name,
                    descriptionIntro: intro,
                    description: desc
                  };
                })
            }
            selectedRateId={selectedRateId}
            onRateSelect={setSelectedRateId}
          />
        </div>
      </div>

      {/* Divider line between rate cards and pass/add-on section (desktop only) */}
      <div className="hidden md:flex w-full justify-center">
        <div className="w-full max-w-[1240px] mx-auto">
          <hr className="border-t-2 border-gray-400" />
        </div>
      </div>

      <div className="w-full flex flex-col items-center">
        <div className="w-full max-w-[1240px] mx-auto flex flex-col lg:flex-row gap-6 py-8" style={{ paddingLeft: 0, paddingRight: 0 }}>
          <div className="w-full lg:w-[60%]">
            <ProductPassList
              products={products}
              selectedPassId={selectedPass?.id}
              onPassSelect={handlePassSelection}
              selectedRateId={selectedRateId}
            />
          </div>

          <div className="hidden lg:block lg:w-[40%]">
            <div className="sticky top-4 flex flex-col gap-6">
              <PassTypes
                rawOptions={getRawOptions()}
                isMultiOption={getIsMultiOption()}
                selectedOptions={selectedOptions}
                onOptionChange={setSelectedOptions}
                rawAddOns={selectedPass?.addOns || []}
                selectedAddOns={selectedAddOns}
                onSelectionChange={handleAddOnSelection}
                onAddToBasket={handleAddToBasket}
                quantity={selectedPass ? quantity : undefined}
                onQuantityChange={setQuantity}
                disabled={!selectedPass}
                buttonText="Add to basket"
                activeCurrency={sessionStorage.getItem('currency') || 'USD'}
                formName="desktop-options"
                showAddOns={getSelectedDelegateRateToggles().showAddOns}
                showOptions={getSelectedDelegateRateToggles().showOptions}
              />

              {getGroupDiscountData().heading && (
                <GroupDiscount data={getGroupDiscountData()} />
              )}

              {getDiscountBlocksData().length > 0 && (
                <DiscountInfo discountBlocks={getDiscountBlocksData()} />
              )}
            </div>
          </div>
        </div>
      </div>

      <PassConfigurationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={selectedPass ? (typeof selectedPass.name === 'object' ? selectedPass.name[config.locale] : selectedPass.name) : ''}
        description={formatDateRange(selectedPass)}
        price={(() => {
          const p = selectedPass?.masterVariant?.prices?.[0];
          return p?.discounted?.value?.centAmount || p?.value?.centAmount || 0;
        })()}
        originalPrice={(() => {
          const p = selectedPass?.masterVariant?.prices?.[0];
          return p?.discounted ? p.value.centAmount : null;
        })()}
        currency={selectedPass?.masterVariant?.prices?.[0]?.value?.currencyCode || 'USD'}
        rawOptions={getRawOptions()}
        rawAddOns={selectedPass?.addOns || []}
        activeCurrency={sessionStorage.getItem('currency') || 'USD'}
        isMultiOption={getIsMultiOption()}
        selectedOptions={selectedOptions}
        onOptionChange={setSelectedOptions}
        selectedAddOns={selectedAddOns}
        onSelectionChange={handleAddOnSelection}
        onAddToBasket={handleAddToBasket}
        buttonText="Add to basket"
        quantity={quantity}
        onQuantityChange={setQuantity}
        showAddOns={getSelectedDelegateRateToggles().showAddOns}
        showOptions={getSelectedDelegateRateToggles().showOptions}
      />

      <ContentBlock
        features={globalEventData?.contentBlocks || []}
        buttonLabel={globalEventData?.contentBlockButtonLabel}
      />
      <FAQ
        heading={globalEventData?.faqData?.heading}
        subheading={globalEventData?.faqData?.subheading}
        items={globalEventData?.faqData?.items}
      />
    </>
  );
}

export default HomePage;