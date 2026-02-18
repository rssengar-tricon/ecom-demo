import { SendEmailUseCase } from './SendEmailUseCase';
import { Email } from '../../domain/entities/Email';
import { TemplateRenderer } from '../../infrastructure/templates/TemplateRenderer';
import { awsSESConfig } from '../../../../config/aws-ses';
import {
  EMAIL_CONFIG,
  ERROR_MESSAGES,
  PRODUCT_TYPE_IDS,
  CUSTOM_FIELDS,
} from '../../../../constants/shareBasketConstants';
import type { ProductRepository } from '../../../commercetools/product/repo';
import type { CategoryRepository } from '../../../commercetools/category/repo';
import type { Order } from '../../../commercetools/order/model';

export interface OrderConfirmationEmailData {
  order?: Order;
  req?: any;
  recipientEmail?: string;
  orderNumber?: string;
  customerEmail?: string; // This seems redundant if recipientEmail is there, but Controller passes both
  isInvoice?: boolean;
  products?: ProductData[];
  paymentDueDuration?: string;
}

export interface ProductData {
  id: string;
  name: string;
  price: number; // in cents
  originalPrice: number | null; // in cents
  date: string;
  location: string;
  addOnsCount: number;
  quantity: number;
  startDate?: string;
  endDate?: string;
}

export interface NextStep {
  title: string;
  description: string;
  icon: string;
}

export class SendOrderConfirmationEmailUseCase {
  constructor(
    private sendEmailUseCase: SendEmailUseCase,
    private templateRenderer: TemplateRenderer,
    private productRepository: ProductRepository,
    private categoryRepository: CategoryRepository
  ) { }

  /**
   * Renders both order confirmation templates with mock data and returns
   * diagnostic info (img src prefixes) to debug broken images. No email is sent.
   */
  getTemplateDiagnostic(): {
    iconsDiagnostic: { iconsPath: string; fileExists: boolean; categoryKeys: Record<string, string[]> };
    orderConfirmation: { imgSrcs: string[]; firstSrcPrefix: string };
    invoiceConfirmation: { imgSrcs: string[]; firstSrcPrefix: string };
    iconsNote: string;
  } {
    const baseUrl = (process.env.EMAIL_BASE_URL || process.env.FRONTEND_URL || 'http://localhost:3001').replace(/\/$/, '');
    const mockData = {
      orderNumber: 'DEBUG-001',
      customerEmail: 'debug@example.com',
      isInvoice: false,
      paymentDueDuration: '30 days',
      nextSteps: [
        { title: 'Step 1', description: 'Description', icon: 'file' },
        { title: 'Step 2', description: 'Description', icon: 'file' }
      ],
      products: [
        { id: '1', name: 'Test Product', price: 9999, originalPrice: null, date: '', location: '', addOnsCount: 0, quantity: 1 }
      ],
      currencyCode: 'USD',
      baseUrl
    };
    const extractImgSrcs = (html: string): string[] => {
      const srcs: string[] = [];
      const re = /<img[^>]+src=["']([^"']+)["']/gi;
      let m;
      while ((m = re.exec(html)) !== null) srcs.push(m[1]);
      return srcs;
    };
    const toPrefix = (s: string, maxLen = 120) =>
      s.length <= maxLen ? s : s.slice(0, maxLen) + '...';
    let orderHtml: string;
    let invoiceHtml: string;
    try {
      orderHtml = this.templateRenderer.render('order-confirmation/order-confirmation', mockData);
    } catch (e) {
      orderHtml = '';
    }
    try {
      invoiceHtml = this.templateRenderer.render('invoice-confirmation/invoice-confirmation', mockData);
    } catch (e) {
      invoiceHtml = '';
    }
    const orderSrcs = extractImgSrcs(orderHtml);
    const invoiceSrcs = extractImgSrcs(invoiceHtml);
    return {
      iconsDiagnostic: this.templateRenderer.getIconsDiagnostic(),
      orderConfirmation: {
        imgSrcs: orderSrcs.map(toPrefix),
        firstSrcPrefix: orderSrcs[0] ? toPrefix(orderSrcs[0]) : '(none)'
      },
      invoiceConfirmation: {
        imgSrcs: invoiceSrcs.map(toPrefix),
        firstSrcPrefix: invoiceSrcs[0] ? toPrefix(invoiceSrcs[0]) : '(none)'
      },
      iconsNote: 'If firstSrcPrefix is empty or "(none)", icons are not loading (check iconsDiagnostic.iconsPath). If it starts with "data:image", many email clients block it—consider hosting images and using absolute URLs.'
    };
  }

  async execute(data: OrderConfirmationEmailData): Promise<void> {
    const { order, req } = data;

    // Determine recipient email with fallback logic
    const recipientEmail = data.recipientEmail
      || order?.customerEmail
      || order?.custom?.fields?.customerEmail
      || req?.user?.email
      || '';

    // Validate email address
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
      throw new Error(ERROR_MESSAGES.INVALID_EMAIL);
    }

    // Determine if this is an invoice order (no payment info = invoice)
    const isInvoice = data.isInvoice ?? (order ? !order.paymentInfo : false);

    // Fetch product data for all line items
    let products = data.products;
    if (!products && order) {
      products = await this.fetchProductData(order, req);
    }
    products = products || [];

    // Fetch next steps from confirmation product
    let nextSteps: NextStep[] = [];
    let paymentDueDuration = data.paymentDueDuration || '30 days';

    if (order) {
      const result = await this.fetchNextSteps(order, isInvoice, recipientEmail, req);
      nextSteps = result.nextSteps;
      if (!data.paymentDueDuration) {
        paymentDueDuration = result.paymentDueDuration;
      }
    } else {
      // If no order, we can't fetch dynamic next steps from product configuration,
      // so we fall back to defaults.
      nextSteps = this.getDefaultNextSteps(isInvoice, recipientEmail);
    }

    // Select template based on payment method
    const templatePath = isInvoice
      ? 'invoice-confirmation/invoice-confirmation'
      : 'order-confirmation/order-confirmation';

    // Prepare template data
    const currencyCode = (data as any).currencyCode || order?.totalPrice?.currencyCode || 'USD';
    const orderNumber = data.orderNumber || (order as any)?.orderNumber || order?.id;

    const baseUrl = (process.env.EMAIL_BASE_URL || process.env.FRONTEND_URL || 'http://localhost:3002').replace(/\/$/, '');
    if (/localhost|127\.0\.0\.1/i.test(baseUrl)) {
      console.warn(
        '[Email] baseUrl is localhost — images in the email will not load for recipients. Set EMAIL_BASE_URL to your public backend URL (e.g. https://api.yourapp.com). See docs/email-deliverability-and-images.md'
      );
    }
    const templateData = {
      orderNumber,
      customerEmail: recipientEmail,
      isInvoice,
      paymentDueDuration,
      nextSteps,
      products,
      currencyCode,
      baseUrl
    };

    // Render the email template
    const htmlContent = this.templateRenderer.render(templatePath, templateData);

    // Create email subject
    const subject = 'Thank You! Your Booking is Reserved.';

    // Create plain text version (fallback)
    const textContent = this.generatePlainTextContent(templateData);

    // Create email entity
    const email = new Email(
      recipientEmail,
      awsSESConfig.senderEmail,
      subject,
      htmlContent,
      textContent
    );

    // Send email
    await this.sendEmailUseCase.execute(email);
  }

  private async fetchProductData(order: Order, req?: any): Promise<ProductData[]> {
    const currencyCode = order.totalPrice?.currencyCode || 'USD';
    let products: ProductData[] = [];

    // Group line items by association-key
    const associationGroups: any = {};

    (order.lineItems || []).forEach((item: any) => {
      const assocKey = item.custom?.fields?.[CUSTOM_FIELDS.ASSOCIATION_KEY];
      if (assocKey) {
        if (!associationGroups[assocKey]) {
          associationGroups[assocKey] = { passes: [], addons: [] };
        }
        associationGroups[assocKey].all = associationGroups[assocKey].all || [];
        associationGroups[assocKey].all.push(item);

        const productTypeId = item.productType?.id;
        // Check for PASS_PRODUCT_TYPE_ID
        if (productTypeId === PRODUCT_TYPE_IDS.PASS) {
          associationGroups[assocKey].passes.push(item);
        }
        // Check for ADDON_PRODUCT_TYPE_ID
        else if (productTypeId === PRODUCT_TYPE_IDS.ADDON) {
          associationGroups[assocKey].addons.push(item);
        }
      }
    });

    const productsList = await Promise.all(Object.entries(associationGroups).map(async ([assocKey, group]: [string, any]) => {
      // Use the first pass as the representative
      const firstPass = group.passes[0];
      if (!firstPass) return null;

      // Fetch Product Details
      const productData: any = await this.productRepository.getProductById(firstPass.productId, req);

      // Calculate total quantity for all passes in this group
      const totalPassQuantity = group.passes.reduce((sum: number, pass: any) => sum + (pass.quantity || 1), 0);

      // Use UNIT price directly from the first pass item (Commercetools source of truth)
      // If discounted, 'value' is original, 'discounted.value' is actual.
      let unitPassPrice = 0;
      let unitOriginalPrice = 0;

      if (firstPass.price) {
        if (firstPass.price.discounted) {
          unitPassPrice = firstPass.price.discounted.value.centAmount;
          unitOriginalPrice = firstPass.price.value.centAmount;
        } else {
          unitPassPrice = firstPass.price.value.centAmount;
          // No discount in line item structure
          unitOriginalPrice = 0;
        }
      }

      // Product Data Processing
      let productName = 'Unknown Product';
      let productLocation = '';
      let productDate = '';

      if (productData) {
        const currentData = productData.masterData?.current || productData.masterData?.staged || productData;

        // 1. Name
        const nameObj = currentData?.name;
        if (nameObj) {
          productName = nameObj['en-US'] || nameObj['en'] || Object.values(nameObj)[0] || 'Unknown Product';
        }

        // 2. Fallback: Check Catalog Price if we don't have an original price yet
        // This handles cases like "Early Bird" where the selected price is lower but not via structural discount
        if (unitOriginalPrice === 0 || unitOriginalPrice <= unitPassPrice) {
          // Find correct variant
          const allVariants = [currentData.masterVariant, ...(currentData.variants || [])];
          const variant = allVariants.find((v: any) => v.id === firstPass.variant.id) || currentData.masterVariant;

          if (variant && variant.prices) {
            const currency = firstPass.price?.value?.currencyCode || 'USD';
            // Try to find the highest price for this currency to show as "Original"
            // (Assuming standard price is higher than early bird)
            const prices = variant.prices.filter((p: any) => p.value.currencyCode === currency);
            if (prices.length > 0) {
              // Sort descending
              prices.sort((a: any, b: any) => b.value.centAmount - a.value.centAmount);
              const highestPrice = prices[0].value.centAmount;

              if (highestPrice > unitPassPrice) {
                unitOriginalPrice = highestPrice;
              }
            }
          }
        }

        // 3. Location (from Category)
        const categories = currentData?.categories;
        if (categories && categories.length > 0) {
          try {
            const categoryData: any = await this.categoryRepository.getCategoryById(categories[0].id, {}, req);

            // Check for utilityProduct (Configuration Product)
            const utilityProductRef = categoryData?.custom?.fields?.utilityProduct;
            if (utilityProductRef) {
              let configProduct = utilityProductRef.obj;
              if (!configProduct && utilityProductRef.id) {
                configProduct = await this.productRepository.getProductDetailsById(utilityProductRef.id, req);
              }

              if (configProduct) {
                const configProductAny: any = configProduct;
                const configAttributes = configProductAny.masterData?.current?.masterVariant?.attributes ||
                  configProductAny.masterData?.staged?.masterVariant?.attributes || configProductAny.masterVariant?.attributes || [];

                const eventVenue = configAttributes.find((a: any) => a.name === 'event-venue')?.value;
                const eventLocation = configAttributes.find((a: any) => a.name === 'event-location')?.value;

                if (eventVenue && eventLocation) {
                  productLocation = `${eventVenue}, ${eventLocation}`;
                } else {
                  productLocation = eventVenue || eventLocation || '';
                }
              }
            } else if (categoryData?.custom?.fields?.venue) {
              productLocation = categoryData.custom.fields.venue;
            }
          } catch (err) {
            console.warn('Error fetching category data:', err);
          }
        }

        // 4. Dates (Attributes)
        const attributes = currentData?.masterVariant?.attributes || currentData?.attributes || [];
        const startDate = attributes.find((a: any) => a.name === 'pass-validity-start-date' || a.name === 'passValidityStartDate')?.value;
        const endDate = attributes.find((a: any) => a.name === 'pass-validity-end-date' || a.name === 'passValidityEndDate')?.value;

        if (startDate && endDate) {
          productDate = `${this.formatDate(startDate)} – ${this.formatDate(endDate)}`;
        } else if (startDate) {
          productDate = this.formatDate(startDate);
        }
      }

      // Use UNIT prices
      const productObj: ProductData = {
        id: firstPass.id,
        name: productName,
        price: unitPassPrice,
        originalPrice: unitOriginalPrice > unitPassPrice ? unitOriginalPrice : null,
        date: productDate,
        location: productLocation,
        addOnsCount: group.addons.length,  // Count of addon line items
        quantity: totalPassQuantity,  // Total quantity of passes
      };

      return productObj;
    }));

    products = productsList.filter((p): p is ProductData => p !== null);
    return products;
  }

  private async fetchNextSteps(order: Order, isInvoice: boolean, recipientEmail: string, req?: any): Promise<{ nextSteps: NextStep[], paymentDueDuration: string }> {
    let nextSteps: NextStep[] = [];
    let paymentDueDuration = '30 days';

    // Try to fetch next steps from confirmation product
    try {
      // Find confirmation product ID from first line item's category
      const firstLineItem = order.lineItems?.[0];
      if (firstLineItem) {
        const productData: any = await this.productRepository.getProductById((firstLineItem as any).productId, req);
        const current = productData?.masterData?.current || productData?.masterData?.staged || productData;
        const categories = current?.categories;

        if (categories && categories.length > 0) {
          const categoryData: any = await this.categoryRepository.getCategoryById(categories[0].id, {}, req);
          const confirmationProductId = categoryData?.custom?.fields?.confirmationProduct?.id;

          if (confirmationProductId) {
            const confirmationProduct: any = await this.productRepository.getProductById(confirmationProductId, req);
            const confirmationCurrent = confirmationProduct?.masterData?.current || confirmationProduct?.masterData?.staged || confirmationProduct;
            const attributes = confirmationCurrent?.masterVariant?.attributes || confirmationCurrent?.attributes || [];

            // Fetch next steps based on payment method
            const stepsAttrName = isInvoice ? 'payByInvoiceConfirmation' : 'payByCardConfirmation';
            const stepsAttr = attributes.find((a: any) => a.name === stepsAttrName);

            if (stepsAttr?.value && Array.isArray(stepsAttr.value)) {
              nextSteps = stepsAttr.value.map((stepAttrs: any) => {
                const getLocText = (val: any) => {
                  if (!val) return '';
                  if (typeof val === 'string') return val;
                  return val['en-US'] || val['en'] || Object.values(val)[0] || '';
                };

                if (Array.isArray(stepAttrs)) {
                  const titleAttr = stepAttrs.find((x: any) => x.name === 'title');
                  const textAttr = stepAttrs.find((x: any) => x.name === 'text');

                  return {
                    title: getLocText(titleAttr?.value),
                    description: getLocText(textAttr?.value),
                    icon: 'file'
                  };
                }
                return { title: '', description: '', icon: 'file' };
              });
            }

            // Fetch payment timeline for invoice
            if (isInvoice) {
              const timelineAttr = attributes.find((a: any) => a.name === 'invoicePaymentTimeline');
              if (timelineAttr?.value) {
                paymentDueDuration = `${timelineAttr.value} days`;
              }
            }
          }
        }
      }
    } catch (err) {
      console.warn('Error fetching next steps from confirmation product:', err);
    }

    // Fallback to default next steps if not fetched
    if (nextSteps.length === 0) {
      nextSteps = this.getDefaultNextSteps(isInvoice, recipientEmail);
    }

    return { nextSteps, paymentDueDuration };
  }

  private getDefaultNextSteps(isInvoice: boolean, recipientEmail: string): NextStep[] {
    return isInvoice
      ? [
        {
          title: 'Invoice payment',
          description: 'You will make payment to the invoice sent over.',
          icon: 'file'
        },
        {
          title: 'Within 3-5 days',
          description: "Customer Service representative will review your order. Meanwhile, costs will be locked and not withdrawn from your payment account.",
          icon: 'file'
        },
        {
          title: 'After verification',
          description: `A final confirmation email will be sent to ${recipientEmail}`,
          icon: 'file'
        },
        {
          title: '2 Weeks before the event',
          description: 'You will receive the tickets, and the event will be available in the event app.',
          icon: 'pass'
        }
      ]
      : [
        {
          title: 'Within 48H',
          description: 'Customer Service representative will review your order. Meanwhile, costs will be locked and not withdrawn from your payment account.',
          icon: 'file'
        },
        {
          title: 'After verification',
          description: `A final confirmation email will be sent to ${recipientEmail}`,
          icon: 'file'
        },
        {
          title: '2 Weeks before the event',
          description: 'You will receive the tickets, and the event will be available in the event app.',
          icon: 'pass'
        }
      ];
  }

  /**
   * Groups line items by association-key, attaching add-ons to their parent items
   * Matches frontend logic in lineItemGrouping.js
   */
  private groupLineItemsByAssociation(lineItems: any[]): any[] {
    if (!lineItems || !Array.isArray(lineItems)) {
      return [];
    }

    // Group by association-key and delegate-rate
    const groupMap: Record<string, any[]> = {};
    const loose: any[] = [];

    lineItems.forEach(item => {
      const assocKey = item.custom?.fields?.['association-key'];
      const delegateRate = item.custom?.fields?.['delegate-rate'];
      let groupKey: string | null = null;

      if (assocKey && delegateRate) {
        groupKey = assocKey + '||' + delegateRate;
      } else if (assocKey) {
        groupKey = assocKey;
      }

      if (groupKey) {
        if (!groupMap[groupKey]) groupMap[groupKey] = [];
        groupMap[groupKey].push(item);
      } else {
        loose.push(item);
      }
    });

    // Build transformed line items
    const transformedLineItems: any[] = [];

    Object.values(groupMap).forEach(groupItems => {
      // Main item: with selected-option or selected-options-list, or first
      const mainItem = groupItems.find(i =>
        i.custom?.fields?.['selected-option'] ||
        i.custom?.fields?.['selected-options-list']?.length > 0
      ) || groupItems[0];

      const addOns = groupItems.filter(i => i !== mainItem);

      // Attach add-ons to main item
      transformedLineItems.push({
        ...mainItem,
        addons: addOns.length > 0 ? addOns : undefined
      });
    });

    // Add loose items as their own group
    loose.forEach(item => {
      transformedLineItems.push({
        ...item,
        addons: undefined
      });
    });

    return transformedLineItems;
  }

  private formatDate(dateString: string): string {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return dateString;
    }
  }

  private generatePlainTextContent(data: any): string {
    const { orderNumber, isInvoice, customerEmail, paymentDueDuration, nextSteps, products } = data;

    return `
Thank You! Your Booking is Reserved.
Your order number is ${orderNumber}

${isInvoice ? 'Payment Pending: Action Required' : 'Payment Confirmed'}

${isInvoice
        ? `We've received your order and it's currently being reviewed by our team. Once approved, you'll receive a confirmation email and invoice. You'll then have ${paymentDueDuration} to complete payment before your tickets are released.`
        : `We've received your order and payment. A receipt has been sent to ${customerEmail}.`
      }

Next steps:
${nextSteps.map((step: NextStep) => `- ${step.title}: ${step.description}`).join('\n')}

Your booking:
${products.map((p: ProductData) => `- ${p.name} (${p.quantity} Pass${p.quantity > 1 ? 'es' : ''}) - ${this.formatPrice(p.price, data.currencyCode)}`).join('\n')}

${isInvoice ? 'Please note that confirmation can take up to 3-5 business days after payment is sent, depending on transfer and review times. We will send a final confirmation email once payment is cleared.' : ''}
    `.trim();
  }

  private formatPrice(centAmount: number, currencyCode: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode
    }).format(centAmount / 100);
  }
}
