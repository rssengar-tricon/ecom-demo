/**
 * Product metadata and available add-ons for cart line items.
 * Same API calls (getProductsByIds, getCategoriesByIds) as previous inline effect.
 */
import { useState, useEffect, useRef } from 'react';
import { getProductsByIds, getCategoriesByIds } from '../../util/cartUtil';

/**
 * @param {Object|null} cart - Current cart with lineItems
 * @param {{ locale: string }} config - App config (e.g. config.locale)
 */
export function useCartPageMetadata(cart, config = { locale: 'en-US' }) {
  const [productMetadata, setProductMetadata] = useState({});
  const [availableAddOns, setAvailableAddOns] = useState({
    products: [],
    productAddOnsMap: {},
  });
  const [metadataLoaded, setMetadataLoaded] = useState(false);
  const metadataRef = useRef(productMetadata);
  metadataRef.current = productMetadata;

  useEffect(() => {
    const fetchMetadata = async () => {
      if (!cart || !cart.lineItems || cart.lineItems.length === 0) {
        setMetadataLoaded(true);
        return;
      }

      const productIds = new Set();
      const addOnIds = new Set();
      cart.lineItems.forEach((li) => {
        productIds.add(li.productId);
        if (li.custom?.fields?.attachedAddOns) {
          li.custom.fields.attachedAddOns.forEach((id) => addOnIds.add(id));
        }
      });

      const allIds = new Set([...productIds, ...addOnIds]);
      if (allIds.size === 0) {
        setMetadataLoaded(true);
        return;
      }

      const currentMetadata = metadataRef.current;
      const missingIds = Array.from(allIds).filter((id) => !currentMetadata[id]);
      if (missingIds.length === 0) {
        setMetadataLoaded(true);
        return;
      }

      setMetadataLoaded(false);

      const products = await getProductsByIds(missingIds);

      const categoryIds = new Set();
      const relatedAddOnIds = new Set();
      products.forEach((p) => {
        if (productIds.has(p.id)) {
          p.masterData.current.categories.forEach((c) => categoryIds.add(c.id));
          const attributes = p.masterData.current.masterVariant.attributes || [];
          const relatedAddOnsAttr = attributes.find(
            (a) => a.name === 'related-addons' || a.name === 'relatedAddOns'
          );
          if (relatedAddOnsAttr?.value) {
            relatedAddOnsAttr.value.forEach((ref) => relatedAddOnIds.add(ref.id));
          }
        }
      });

      let categories = [];
      if (categoryIds.size > 0) {
        categories = await getCategoriesByIds(Array.from(categoryIds));
      }
      const categoryMap = {};
      categories.forEach((c) => {
        categoryMap[c.id] = c;
      });

      const configProductIds = new Set();
      categories.forEach((c) => {
        if (c.custom?.fields?.utilityProduct?.id) {
          configProductIds.add(c.custom.fields.utilityProduct.id);
        }
      });

      let configProducts = [];
      if (configProductIds.size > 0) {
        configProducts = await getProductsByIds(Array.from(configProductIds));
      }
      const configProductMap = {};
      configProducts.forEach((cp) => {
        configProductMap[cp.id] = cp;
      });

      const missingAddOnIds = Array.from(relatedAddOnIds).filter(
        (id) => !products.find((p) => p.id === id)
      );
      if (missingAddOnIds.length > 0) {
        const addOnProducts = await getProductsByIds(missingAddOnIds);
        products.push(...addOnProducts);
      }

      const newMetadata = {};
      const productAddOnsMap = {};

      const locale = config.locale || 'en-US';

      products.forEach((p) => {
        const name =
          p.masterData.current.name[locale] ||
          p.masterData.current.name['en-US'] ||
          Object.values(p.masterData.current.name)[0];

        const priceObj = p.masterData.current.masterVariant.prices[0];
        let price = 0;
        let originalPrice = null;
        if (priceObj) {
          if (priceObj.discounted) {
            price = (priceObj.discounted.value?.centAmount || 0) / 100;
            originalPrice = (priceObj.value?.centAmount || 0) / 100;
          } else {
            price = (priceObj.value?.centAmount || 0) / 100;
          }
        }

        const attributes = p.masterData.current.masterVariant.attributes || [];
        const startAttr = attributes.find(
          (a) => a.name === 'pass-validity-start-date' || a.name === 'passValidityStartDate'
        );
        const endAttr = attributes.find(
          (a) => a.name === 'pass-validity-end-date' || a.name === 'passValidityEndDate'
        );
        const eventSessionsAttr = attributes.find(
          (a) =>
            a.name === 'pass-options' || a.name === 'event-sessions' || a.name === 'eventSessions'
        );
        const rawOptions = eventSessionsAttr?.value || [];
        const isMultiOption = attributes.find((a) => a.name === 'is-multi-option')?.value || false;
        const marketingTagAttr = attributes.find(
          (a) => a.name === 'marketing-tag' || a.name === 'marketingTag'
        );
        const marketingTag = marketingTagAttr?.value;

        let venue = '';
        let location = '';
        if (productIds.has(p.id)) {
          for (const catRef of p.masterData.current.categories) {
            const cat = categoryMap[catRef.id];
            if (cat) {
              if (cat.custom?.fields?.utilityProduct?.id) {
                const configP = configProductMap[cat.custom.fields.utilityProduct.id];
                if (configP) {
                  const cpAttrs = configP.masterData.current.masterVariant.attributes || [];
                  const v = cpAttrs.find((a) => a.name === 'event-venue')?.value;
                  const l = cpAttrs.find((a) => a.name === 'event-location')?.value;
                  if (v) venue = v;
                  if (l) location = l;
                  if (venue || location) break;
                }
              }
              if (
                !venue &&
                !location &&
                (cat.custom?.fields?.venue || cat.custom?.fields?.location)
              ) {
                if (cat.custom?.fields?.venue) venue = cat.custom.fields.venue;
                if (cat.custom?.fields?.location) location = cat.custom.fields.location;
                break;
              }
            }
          }
        }

        newMetadata[p.id] = {
          name,
          price,
          originalPrice,
          startDate: startAttr?.value,
          endDate: endAttr?.value,
          venue,
          location,
          rawOptions,
          isMultiOption,
          marketingTag,
          discountName:
            priceObj?.discounted?.discount?.obj?.name?.[locale] ||
            priceObj?.discounted?.discount?.obj?.name?.['en-US'],
          prices: p.masterData.current.masterVariant.prices,
        };

        if (productIds.has(p.id)) {
          const relatedAddOnsAttr = attributes.find(
            (a) => a.name === 'related-addons' || a.name === 'relatedAddOns'
          );
          if (relatedAddOnsAttr?.value) {
            productAddOnsMap[p.id] = relatedAddOnsAttr.value.map((ref) => ref.id);
          } else {
            productAddOnsMap[p.id] = [];
          }
        }
      });

      setProductMetadata((prev) => ({ ...prev, ...newMetadata }));
      setAvailableAddOns({ products, productAddOnsMap });
      setMetadataLoaded(true);
    };

    fetchMetadata();
  }, [cart]);

  return { productMetadata, availableAddOns, metadataLoaded };
}
