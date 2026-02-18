import { healthController } from "../features/commercetools/health/handler";
import { CommercetoolsPaymentRepository } from "../features/commercetools/payment/repo.commercetools";
import type { PaymentRepository } from "../features/commercetools/payment/repo";
import {
  CreatePaymentIntentUseCase,
  CreateCheckoutSessionUseCase,
  GetCheckoutSessionByIdUseCase,
  ProcessTransfersUseCase,
  ProcessTransfersForPaymentIntentUseCase,
  GetPaymentIntentByIdUseCase,
  CreatePaymentUseCase,
} from "../features/commercetools/payment/service";
import { PaymentController } from "../features/commercetools/payment/handler";
import { CommercetoolsProjectRepository } from "../features/commercetools/project/repo.commercetools";
import { GetProjectUseCase, GetProjectQrUseCase, RemoveQrUseCase } from "../features/commercetools/project/service";
import { ProjectController } from "../features/commercetools/project/handler";
import { CommercetoolsCartRepository } from "../features/commercetools/cart/repo.commercetools";
import { CartController } from "../features/commercetools/cart/handler";
import {
  CreateShareTokenUseCase,
  GetSharedCartUseCase,
  AddItemUseCase,
  UpdateItemUseCase,
  GetCartUseCase,

  SyncCartPricesUseCase,
  LoginMergeUseCase,
  ExecuteCartActionsUseCase,
} from "../features/commercetools/cart/service";
import CommercetoolsProductRepository from "../features/commercetools/product/repo.commercetools";
import { ProductController } from "../features/commercetools/product/handler";
import {
  GetProductsUseCase,
  GetProductByIdUseCase,
  GetProductDetailsByIdUseCase,
  GetProductSelectionsUseCase,
  GetProductsBySelectionIdUseCase,
  GetProductDetailsByQueryUseCase,
  GetProductByKeyUseCase,
} from "../features/commercetools/product/service";
import { CommercetoolsStoreRepository } from "../features/commercetools/store/repo.commercetools";
import { GetStoreListUseCase, GetStoreByKeyUseCase } from "../features/commercetools/store/service";
import { StoreController } from "../features/commercetools/store/handler";
import { CommercetoolsOrderRepository } from "../features/commercetools/order/repo.commercetools";
import {
  GetOrderListUseCase,
  GetOrderByIdUseCase,
  CreateOrderUseCase,
  UpdateOrderUseCase,
  PlaceOrderInvoiceUseCase,
} from "../features/commercetools/order/service";
import { OrderController } from "../features/commercetools/order/handler";
import { CommercetoolsChannelRepository } from "../features/commercetools/channel/repo.commercetools";
import { GetChannelListUseCase } from "../features/commercetools/channel/service";
import { ChannelController } from "../features/commercetools/channel/handler";
import { CommercetoolsCustomerGroupRepository } from "../features/commercetools/customer-group/repo.commercetools";
import { GetCustomerGroupListUseCase } from "../features/commercetools/customer-group/service";
import { CustomerGroupController } from "../features/commercetools/customer-group/handler";
import { CommercetoolsDiscountRepository } from "../features/commercetools/discount/repo.commercetools";
import {
  GetProductDiscountListUseCase,
  GetProductDiscountByIdUseCase,
  GetCartDiscountListUseCase,
} from "../features/commercetools/discount/service";
import { DiscountController } from "../features/commercetools/discount/handler";
import { TaxController } from "../features/commercetools/tax/handler";
import { CalculateTaxUseCase } from "../features/commercetools/tax/service";
import { CommercetoolsTaxRepository } from "../features/commercetools/tax/repo.commercetools";
import type { TaxRepository } from "../features/commercetools/tax/repo";
import { AuthController } from "../features/auth/handler";
import { LoginUseCase } from "../features/auth/service";
import { PingAuthRepository } from "../features/auth/repo.ping";
import { SESEmailRepository } from "../features/email/infrastructure/repositories/SESEmailRepository";
import { TemplateRenderer } from "../features/email/infrastructure/templates/TemplateRenderer";
import { SendEmailUseCase } from "../features/email/application/use-cases/SendEmailUseCase";
import { SendShareBasketEmailUseCase } from "../features/email/application/use-cases/SendShareBasketEmailUseCase";
import { SendOrderConfirmationEmailUseCase } from "../features/email/application/use-cases/SendOrderConfirmationEmailUseCase";
import { EmailController } from "../features/email/interface/controllers/EmailController";
// import { apiRoot } from "../config/commercetools";
import { CategoryController } from "../features/commercetools/category/handler";
import { CommercetoolsCategoryRepository } from "../features/commercetools/category/repo.commercetools";
import type { CategoryRepository } from "../features/commercetools/category/repo";
import {
  GetCategoriesUseCase,
  GetCategoryByIdUseCase,
  GetCategoryByKeyUseCase,
} from "../features/commercetools/category/service";
const cartRepository = new CommercetoolsCartRepository();
const createShareTokenUseCase = new CreateShareTokenUseCase(cartRepository);
const getSharedCartUseCase = new GetSharedCartUseCase(cartRepository);

const productRepository = new CommercetoolsProductRepository();

const addItemUseCase = new AddItemUseCase(cartRepository);

const updateItemUseCase = new UpdateItemUseCase(cartRepository);

const getCartUseCase = new GetCartUseCase(cartRepository);

const syncCartPricesUseCase = new SyncCartPricesUseCase(cartRepository);
const loginMergeUseCase = new LoginMergeUseCase(cartRepository);
const executeCartActionsUseCase = new ExecuteCartActionsUseCase(cartRepository);

const getProductsUseCase = new GetProductsUseCase(productRepository);
const getProductByIdUseCase = new GetProductByIdUseCase(productRepository);
const getProductDetailsByIdUseCase = new GetProductDetailsByIdUseCase(productRepository);
const getProductSelectionsUseCase = new GetProductSelectionsUseCase(productRepository);
const getProductsBySelectionIdUseCase = new GetProductsBySelectionIdUseCase(productRepository);
const getProductDetailsByQueryUseCase = new GetProductDetailsByQueryUseCase(productRepository);
const getProductByKeyUseCase = new GetProductByKeyUseCase(productRepository);
export const productController = new ProductController(getProductsUseCase, getProductByIdUseCase, getProductDetailsByIdUseCase, getProductSelectionsUseCase, getProductsBySelectionIdUseCase, getProductDetailsByQueryUseCase, getProductByKeyUseCase);

export const cartController = new CartController(
  createShareTokenUseCase,
  getSharedCartUseCase,
  addItemUseCase,
  updateItemUseCase,
  getCartUseCase,
  syncCartPricesUseCase,
  loginMergeUseCase,
  executeCartActionsUseCase,
);

const storeRepository = new CommercetoolsStoreRepository();
const getStoreListUseCase = new GetStoreListUseCase(storeRepository);
const getStoreByKeyUseCase = new GetStoreByKeyUseCase(storeRepository);
export const storeController = new StoreController(getStoreListUseCase, getStoreByKeyUseCase);

// Category dependencies (needed by email use case)
const categoryRepository: CategoryRepository = new CommercetoolsCategoryRepository();
const getCategoriesUseCase = new GetCategoriesUseCase(categoryRepository);
const getCategoryByIdUseCase = new GetCategoryByIdUseCase(categoryRepository);
const getCategoryByKeyUseCase = new GetCategoryByKeyUseCase(categoryRepository);
export const categoryController = new CategoryController(getCategoriesUseCase, getCategoryByIdUseCase, getCategoryByKeyUseCase);

// Email dependencies
const emailRepository = new SESEmailRepository();
const templateRenderer = new TemplateRenderer();
const sendEmailUseCase = new SendEmailUseCase(emailRepository);
const sendShareBasketEmailUseCase = new SendShareBasketEmailUseCase(sendEmailUseCase, templateRenderer);
const sendOrderConfirmationEmailUseCase = new SendOrderConfirmationEmailUseCase(
  sendEmailUseCase,
  templateRenderer,
  productRepository,
  categoryRepository
);

const orderRepository = new CommercetoolsOrderRepository();
const cartRepositoryForOrder = new CommercetoolsCartRepository();
const getOrderListUseCase = new GetOrderListUseCase(orderRepository);
const getOrderByIdUseCase = new GetOrderByIdUseCase(orderRepository);
const createOrderUseCase = new CreateOrderUseCase(orderRepository, sendOrderConfirmationEmailUseCase);
const updateOrderUseCase = new UpdateOrderUseCase(orderRepository);
const placeOrderInvoiceUseCase = new PlaceOrderInvoiceUseCase(orderRepository, cartRepositoryForOrder, sendOrderConfirmationEmailUseCase);
export const orderController = new OrderController(
  getOrderListUseCase,
  getOrderByIdUseCase,
  createOrderUseCase,
  updateOrderUseCase,
  placeOrderInvoiceUseCase
);

const channelRepository = new CommercetoolsChannelRepository();
const getChannelListUseCase = new GetChannelListUseCase(channelRepository);
export const channelController = new ChannelController(getChannelListUseCase);

const customerGroupRepository = new CommercetoolsCustomerGroupRepository();
const getCustomerGroupListUseCase = new GetCustomerGroupListUseCase(customerGroupRepository);
export const customerGroupController = new CustomerGroupController(getCustomerGroupListUseCase);

const discountRepository = new CommercetoolsDiscountRepository();
const getProductDiscountListUseCase = new GetProductDiscountListUseCase(discountRepository);
const getCartDiscountListUseCase = new GetCartDiscountListUseCase(discountRepository);
const getProductDiscountByIdUseCase = new GetProductDiscountByIdUseCase(discountRepository);
export const discountController = new DiscountController(getProductDiscountListUseCase, getCartDiscountListUseCase, getProductDiscountByIdUseCase);

const taxRepository: TaxRepository = new CommercetoolsTaxRepository();
const calculateTaxUseCase = new CalculateTaxUseCase(taxRepository);
export const taxController = new TaxController(calculateTaxUseCase);

const projectRepository = new CommercetoolsProjectRepository();
const getProjectUseCase = new GetProjectUseCase(projectRepository);
const getProjectQrUseCase = new GetProjectQrUseCase(projectRepository);
const removeQrUseCase = new RemoveQrUseCase(projectRepository);
export const projectController = new ProjectController(getProjectUseCase, getProjectQrUseCase, getCategoryByIdUseCase, removeQrUseCase);

const paymentRepository: PaymentRepository = new CommercetoolsPaymentRepository();
const createPaymentIntentUseCase = new CreatePaymentIntentUseCase(paymentRepository);
const createCheckoutSessionUseCase = new CreateCheckoutSessionUseCase(paymentRepository);
const getCheckoutSessionByIdUseCase = new GetCheckoutSessionByIdUseCase(paymentRepository);
const processTransfersUseCase = new ProcessTransfersUseCase(paymentRepository);
const processTransfersForPaymentIntentUseCase = new ProcessTransfersForPaymentIntentUseCase(paymentRepository);
const getPaymentIntentByIdUseCase = new GetPaymentIntentByIdUseCase(paymentRepository);
const createPaymentUseCase = new CreatePaymentUseCase(paymentRepository);
export const paymentController = new PaymentController(
  createPaymentIntentUseCase,
  createCheckoutSessionUseCase,
  getCheckoutSessionByIdUseCase,
  processTransfersUseCase,
  processTransfersForPaymentIntentUseCase,
  getPaymentIntentByIdUseCase,
  createPaymentUseCase
);


const authRepository = new PingAuthRepository();
const loginUseCase = new LoginUseCase(authRepository);
export const authController = new AuthController(loginUseCase);


export const emailController = new EmailController(sendShareBasketEmailUseCase, sendOrderConfirmationEmailUseCase);
export { healthController };

/** Aggregated deps for boot and per-feature route mounting */
export const appDeps = {
  healthController,
  cartController,
  productController,
  storeController,
  orderController,
  channelController,
  customerGroupController,
  discountController,
  projectController,
  taxController,
  paymentController,
  authController,
  emailController,
  categoryController,
};
export type AppDeps = typeof appDeps;