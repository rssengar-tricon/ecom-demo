import { SendOrderConfirmationEmailUseCase, OrderConfirmationEmailData } from '../SendOrderConfirmationEmailUseCase';
import { SendEmailUseCase } from '../SendEmailUseCase';
import { TemplateRenderer } from '../../../infrastructure/templates/TemplateRenderer';
import { Email } from '../../../domain/entities/Email';
import type { ProductRepository } from '../../../../commercetools/product/repo';
import type { CategoryRepository } from '../../../../commercetools/category/repo';
import type { Order } from '../../../../commercetools/order/model';

describe('SendOrderConfirmationEmailUseCase', () => {
  let useCase: SendOrderConfirmationEmailUseCase;
  let mockSendEmailUseCase: jest.Mocked<SendEmailUseCase>;
  let mockTemplateRenderer: jest.Mocked<TemplateRenderer>;
  let mockProductRepository: jest.Mocked<ProductRepository>;
  let mockCategoryRepository: jest.Mocked<CategoryRepository>;

  beforeEach(() => {
    mockSendEmailUseCase = {
      execute: jest.fn()
    } as any;
    
    mockTemplateRenderer = {
      render: jest.fn().mockReturnValue('<html>mock email</html>')
    } as any;

    mockProductRepository = {
      getProductById: jest.fn().mockResolvedValue({
        id: 'prod-123',
        masterData: {
          current: {
            name: { 'en-US': 'Test Event' },
            masterVariant: {
              prices: [{ value: { centAmount: 10000, currencyCode: 'USD' } }],
              attributes: [
                { name: 'pass-validity-start-date', value: '2024-01-01' },
                { name: 'pass-validity-end-date', value: '2024-01-05' }
              ]
            },
            categories: [{ id: 'cat-123' }]
          }
        }
      }),
      getProductDetailsById: jest.fn().mockResolvedValue({
        id: 'util-123',
        masterData: {
          current: {
            masterVariant: {
              attributes: [
                { name: 'event-venue', value: 'Test Venue' },
                { name: 'event-location', value: 'Test City, USA' }
              ]
            }
          }
        }
      })
    } as any;

    mockCategoryRepository = {
      getCategoryById: jest.fn().mockResolvedValue({
        id: 'cat-123',
        custom: {
          fields: {
            utilityProduct: {
              id: 'util-123'
            },
            confirmationProduct: {
              id: 'conf-123'
            }
          }
        }
      })
    } as any;

    useCase = new SendOrderConfirmationEmailUseCase(
      mockSendEmailUseCase,
      mockTemplateRenderer,
      mockProductRepository,
      mockCategoryRepository
    );
  });

  const mockOrder: any = {
    id: 'order-123',
    version: 1,
    createdAt: '2024-01-01T00:00:00Z',
    lastModifiedAt: '2024-01-01T00:00:00Z',
    customerEmail: 'soumo.saha@informa.com',
    totalPrice: {
      type: 'centPrecision',
      currencyCode: 'USD',
      centAmount: 10000,
      fractionDigits: 2
    },
    taxMode: 'Platform',
    inventoryMode: 'None',
    orderState: 'Open',
    origin: 'Customer',
    shippingMode: 'Single',
    lineItems: [
      {
        id: 'line-item-123',
        productId: 'prod-123',
        name: { 'en-US': 'Test Event' },
        quantity: 1,
        price: {
          value: {
            type: 'centPrecision',
            currencyCode: 'USD',
            centAmount: 10000,
            fractionDigits: 2
          }
        },
        totalPrice: {
          type: 'centPrecision',
          currencyCode: 'USD',
          centAmount: 10000,
          fractionDigits: 2
        },
        variant: {
          id: 1,
          attributes: []
        }
      }
    ],
    customLineItems: [],
    syncInfo: [],
    returnInfo: [],
    shipping: [],
    itemShippingAddresses: [],
    refusedGifts: [],
    discountCodes: [],
    directDiscounts: [],
    priceRoundingMode: 'HalfEven',
    taxRoundingMode: 'HalfEven',
    taxCalculationMode: 'LineItemLevel',
    country: 'US',
    shippingAddress: {
      firstName: 'Test',
      lastName: 'User',
      streetName: 'Main St',
      streetNumber: '123',
      postalCode: '10001',
      city: 'New York',
      country: 'US'
    },
    lastMessageSequenceNumber: 0,
    type: 'Order',
    createdBy: {
      clientId: 'test-client',
      isPlatformClient: false
    },
    lastModifiedBy: {
      clientId: 'test-client',
      isPlatformClient: false
    },
    transactionFee: false
  };

  it('should send invoice email for order without payment info', async () => {
    const orderData: OrderConfirmationEmailData = {
      order: mockOrder,
      req: {}
    };

    await useCase.execute(orderData);

    expect(mockProductRepository.getProductById).toHaveBeenCalled();
    expect(mockProductRepository.getProductDetailsById).toHaveBeenCalledWith('util-123', {});
    expect(mockTemplateRenderer.render).toHaveBeenCalledWith(
      'invoice-confirmation/invoice-confirmation',
      expect.objectContaining({
        orderNumber: 'order-123',
        customerEmail: 'soumo.saha@informa.com',
        isInvoice: true
      })
    );
    expect(mockSendEmailUseCase.execute).toHaveBeenCalledTimes(1);
  });

  it('should send card payment email for order with payment info', async () => {
    const orderWithPayment: any = {
      ...mockOrder,
      paymentInfo: {
        payments: [{ id: 'payment-123' }]
      }
    };

    const orderData: OrderConfirmationEmailData = {
      order: orderWithPayment,
      req: {}
    };

    await useCase.execute(orderData);

    expect(mockTemplateRenderer.render).toHaveBeenCalledWith(
      'order-confirmation/order-confirmation',
      expect.objectContaining({
        orderNumber: 'order-123',
        isInvoice: false
      })
    );
  });

  it('should throw error for invalid email', async () => {
    const invalidOrder: any = {
      ...mockOrder,
      customerEmail: 'invalid-email'
    };

    const orderData: OrderConfirmationEmailData = {
      order: invalidOrder,
      req: {}
    };

    await expect(useCase.execute(orderData)).rejects.toThrow();
  });

  it('should use fallback email from custom fields if customerEmail is missing', async () => {
    const orderWithoutEmail = {
      ...mockOrder,
      customerEmail: undefined,
      custom: {
        fields: {
          customerEmail: 'soumo.saha@informa.com'
        }
      }
    } as any;

    const orderData: OrderConfirmationEmailData = {
      order: orderWithoutEmail,
      req: {}
    };

    await useCase.execute(orderData);

    expect(mockSendEmailUseCase.execute).toHaveBeenCalledTimes(1);
    const sentEmail = mockSendEmailUseCase.execute.mock.calls[0][0];
    expect(sentEmail.to).toBe('soumo.saha@informa.com');
  });
});
