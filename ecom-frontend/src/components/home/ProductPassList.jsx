import { useEffect, useState } from 'react';
// apiRoot removed
import PassCard from '../pass/PassCard';
import config from '../../config';
// Loader removed
import { usePlatformData } from '../../hooks/usePlatformData';
import { formatDateRange as formatDateRangeUtil } from '../../util/dateUtil';

const ProductPassList = ({ products = [], selectedPassId, onPassSelect, selectedRateId }) => {
  // fetching logic removed
  // loading state removed
  const { eventData } = usePlatformData();
  const labels = eventData?.labels;

  // fetchProducts, fetchAddOns, getAttribute removed (lifted to parent)

  // formatDateRange helper kept for local usage if needed, or rely on parent?
  // Actually, parent passed `products`. But `ProductPassList` calculates `formatDateRange` for display.
  // Wait, `formatDateRange` inside `ProductPassList` relies on `getAttribute`.
  // I should keep these helpers here for display purposes.

  const getAttribute = (product, attributeName) => {
    const attr = product.masterVariant.attributes?.find(a => a.name === attributeName);
    return attr?.value || null;
  };

  const formatDateRange = (product) => {
    const startDate = getAttribute(product, 'pass-validity-start-date');
    const endDate = getAttribute(product, 'pass-validity-end-date');
    return formatDateRangeUtil(startDate, endDate);
  };

  const formatPrice = (price) => {
    if (!price) return 'N/A';
    const amount = price.value.centAmount / 100;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: price.value.currencyCode
    }).format(amount);
  };

  const handlePassClick = (product) => {
    // Always send the full product object as before
    if (onPassSelect) {
      onPassSelect(product);
    }
  };

  if (!products || products.length === 0) {
    return <div className="p-8">No products found</div>;
  }

  return (
    <div className="w-full space-y-6">
      {products.map((product) => {
        const locale = config.locale || 'en-US';

        // Determine if this is a main pass or an add-on/option
        const hasCustomerGroupPrice = product.masterVariant.prices?.some(p => p.customerGroup);
        let priceObj = null;
        if (hasCustomerGroupPrice && selectedRateId) {
          priceObj = product.masterVariant.prices?.find(
            p => p.customerGroup && p.customerGroup.id === selectedRateId
          );
        }
        // For add-ons/options (no customer group price), or if no match, use first price
        if (!priceObj) {
          priceObj = product.masterVariant.prices?.[0];
        }

        // Calculate prices
        let displayPrice = 'N/A';
        let originalPrice = null;

        if (priceObj) {
          if (priceObj.discounted) {
            displayPrice = formatPrice(priceObj.discounted);
            originalPrice = formatPrice(priceObj);
          } else {
            displayPrice = formatPrice(priceObj);
          }
        }

        const benefits = getAttribute(product, 'pass-benefits') || [];
        const marketingTag = getAttribute(product, 'marketing-tag');

        // Extract discount details
        let discountName = null;
        let savedAmount = null;

        if (priceObj && priceObj.discounted && priceObj.discounted.discount && priceObj.discounted.discount.obj) {
          const discountObj = priceObj.discounted.discount.obj;
          discountName = discountObj.name[locale] || discountObj.name['en-US'];

          const originalAmount = priceObj.value.centAmount;
          const discountedAmount = priceObj.discounted.value.centAmount;
          const savedCents = originalAmount - discountedAmount;

          if (savedCents > 0) {
            savedAmount = new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency: priceObj.value.currencyCode,
              minimumFractionDigits: 0,
              maximumFractionDigits: 0
            }).format(savedCents / 100);

            // Add minus sign formatting if not present (currency format usually handles it for negative, but we want "-$200")
            // Since we calculated positive difference, we prepend minus.
            savedAmount = `-${savedAmount}`;
          }
        } else if (marketingTag?.toLowerCase().includes('early bird')) {
          // Fallback to marketing tag if no commercial tool discount found but tag exists
          // This maintains legacy behavior just in case
          // But we won't have an exact amount to show unless we hardcode or calculate differently
          // For now, let's just stick to the requested API approach.
          // If we really need to support the tag without a real price discount, we'd need more business logic.
          // Given the prompt "Fetch the name of discount and price of discount", 
          // we rely on priceObj.discounted.
        }

        const isEarlyBird = !!discountName || marketingTag?.toLowerCase().includes('early bird');
        const isSelected = selectedPassId === product.id;
        const startDate = getAttribute(product, 'pass-validity-start-date');
        const endDate = getAttribute(product, 'pass-validity-end-date');

        return (
          <PassCard
            key={product.id}
            title={product.name[locale] || product.name['en-US']}
            dateRange={formatDateRange(product)}
            startDate={startDate}
            endDate={endDate}
            price={displayPrice}
            originalPrice={originalPrice}
            description={product.description?.[locale] || product.description?.['en-US'] || 'No description available'}
            benefits={benefits}
            isActive={isSelected}
            onClick={() => handlePassClick(product)}
            actionLabel="Select Pass"
            onAction={() => handlePassClick(product)}
            passData={product}
            isEarlyBird={isEarlyBird}
            discountName={discountName}
            savedAmount={savedAmount}
            discountText={isEarlyBird ? (discountName || marketingTag) : null}
            whoForLabel={labels?.passSectionHeadingAudience || "Who's this pass for?"}
            accessLabel={labels?.passSectionHeadingBenefits || "Get full access to:"}
          />
        );
      })}
    </div>
  );
};

export default ProductPassList;
