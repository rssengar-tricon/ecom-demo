import axios from "axios";
import { BaseCommercetoolsRepository } from "../BaseCommercetoolsRepository";
import type { OrderListResponse, OrderByIdResponse, Order, OrderUpdateRequest } from "./model";
import type { OrderRepository } from "./repo";
import { CommercetoolsCartRepository } from "../cart/repo.commercetools";
import { CommercetoolsStoreRepository } from "../store/repo.commercetools";
import { ORDER_REFERENCE_TYPE_CART } from "../constants/orderConstants";


const AMBER_COUNTRY_PRODUCT_KEY = process.env.AMBER_COUNTRY_PRODUCT_KEY;

export class CommercetoolsOrderRepository
  extends BaseCommercetoolsRepository
  implements OrderRepository {
  async getOrderList(req?: any): Promise<OrderListResponse> {
    const config = this.getConfig();
    const url = `${config.apiUrl}/${config.projectKey}/orders`;
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(url, { headers, params: req?.query });
    return response.data;
  }

  async getOrderById(id: string, req?: any): Promise<OrderByIdResponse> {
    const config = this.getConfig();
    const url = `${config.apiUrl}/${config.projectKey}/orders/${id}`;
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(url, { headers, params: req?.query });
    return response.data;
  }

  async createOrder(cartId: string, req?: any): Promise<Order> {
    let cartDetails;
    if (cartId) {
      const cartRepository = new CommercetoolsCartRepository();
      cartDetails = await cartRepository.getCartModel(cartId, req);
    }

    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const payload = {
      version: cartDetails?.version,
      cart: { id: cartId },
      typeId: ORDER_REFERENCE_TYPE_CART,
    };
    try {
      const response = await axios.post(
        `${config.apiUrl}/${config.projectKey}/orders`,
        payload,
        { headers }
      );
      return response.data as Order;
    } catch (error: any) {
      if (error.response) {
        console.error(
          "[CommercetoolsOrderRepository] Create order error response:",
          JSON.stringify(error.response.data)
        );
      } else {
        console.error("[CommercetoolsOrderRepository] Create order error:", error);
      }
      throw error;
    }
  }

  async createOrderFromCart(cartId: string, cartVersion: number, req?: any): Promise<Order> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const payload = {
      cart: { id: cartId, typeId: "cart" },
      version: cartVersion,
    };
    const response = await axios.post(
      `${config.apiUrl}/${config.projectKey}/orders`,
      payload,
      { headers }
    );
    return response.data as Order;
  }

  async addPaymentToOrder(
    orderId: string,
    orderVersion: number,
    paymentDetails: {
      amount: { currencyCode: string; centAmount: number };
      stripePaymentIntentId: string;
      paymentMethodInfo?: { paymentInterface: string; method: string };
    },
    req?: any,
  ): Promise<Order> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const paymentMethodInfo = paymentDetails.paymentMethodInfo || {
      paymentInterface: "Stripe",
      method: "card",
    };
    const paymentPayload = {
      amountPlanned: paymentDetails.amount,
      paymentMethodInfo,
      interfaceId: paymentDetails.stripePaymentIntentId,
      transactions: [
        {
          type: "Charge",
          amount: paymentDetails.amount,
          state: "Success",
          interactionId: paymentDetails.stripePaymentIntentId,
        },
      ],
    };
    const paymentRes = await axios.post(
      `${config.apiUrl}/${config.projectKey}/payments`,
      paymentPayload,
      { headers }
    );
    const payment = paymentRes.data;
    const updatedOrderRes = await axios.post(
      `${config.apiUrl}/${config.projectKey}/orders/${orderId}`,
      {
        version: orderVersion,
        actions: [
          {
            action: "addPayment",
            payment: { typeId: "payment", id: payment.id },
          },
        ],
      },
      { headers }
    );
    const updatedOrder = updatedOrderRes.data as Order;



    return updatedOrder;
  }

  async checkAndSetAmberCountry(order: Order, cart: any, req?: any): Promise<Order> {
    try {
      const billingAddress = cart?.billingAddress;
      let isAmberCountryOrder = false;
      if (billingAddress?.country) {
        const amberList = await this.fetchAmberCountries(req);
        isAmberCountryOrder = amberList.includes(billingAddress.country);
      }
      let legalEntityCode: string | null = null;
      const store = cart?.store;
      const storeObjFields = (store as any)?.obj?.custom?.fields;
      const storeFields = (store as any)?.custom?.fields;
      if (storeObjFields) {
        legalEntityCode = storeObjFields.LegalEntityCode || storeObjFields.legalEntityCode || null;
      } else if (storeFields) {
        legalEntityCode = storeFields.LegalEntityCode || storeFields.legalEntityCode || null;
      }
      if (!legalEntityCode && store?.key) {
        const storeRepo = new CommercetoolsStoreRepository();
        const fetchedStore = await storeRepo.getStoreByKey(store.key, req);
        const fields = (fetchedStore as any)?.custom?.fields;
        legalEntityCode = fields?.LegalEntityCode || fields?.legalEntityCode || null;
      }
      if (!legalEntityCode && store?.id) {
        const config = this.getConfig();
        const headers = await this.getAuthHeaders(req);
        const storeRes = await axios.get(
          `${config.apiUrl}/${config.projectKey}/stores/${store.id}`,
          { headers }
        );
        const fields = (storeRes.data as any)?.custom?.fields;
        legalEntityCode = fields?.LegalEntityCode || fields?.legalEntityCode || null;
      }
      if (!legalEntityCode) {
        const defaultStoreId = process.env.DEFAULT_STORE_ID || process.env.REACT_APP_STORE_ID;
        if (defaultStoreId) {
          const config = this.getConfig();
          const headers = await this.getAuthHeaders(req);
          const storeRes = await axios.get(
            `${config.apiUrl}/${config.projectKey}/stores/${defaultStoreId}`,
            { headers }
          );
          const fields = (storeRes.data as any)?.custom?.fields;
          legalEntityCode = fields?.LegalEntityCode || fields?.legalEntityCode || null;
        }
      }
      return this.setOrderCustomField(
        order.id,
        order.version!,
        isAmberCountryOrder,
        legalEntityCode || "",
        req
      );
    } catch (e: any) {
      console.warn("Amber country check failed:", e.message);
      return order;
    }
  }

  private async fetchAmberCountries(req?: any): Promise<string[]> {
    if (!AMBER_COUNTRY_PRODUCT_KEY) return [];
    try {
      const config = this.getConfig();
      const headers = await this.getAuthHeaders(req);
      const productRes = await axios.get(
        `${config.apiUrl}/${config.projectKey}/products/key=${AMBER_COUNTRY_PRODUCT_KEY}`,
        { headers }
      );
      const product = productRes.data;
      const attributes =
        product?.masterData?.current?.masterVariant?.attributes ||
        product?.masterData?.staged?.masterVariant?.attributes ||
        [];
      const amberAttr = attributes.find((a: any) => a.name === "amber-country-iso-codes");
      return amberAttr?.value || [];
    } catch {
      return [];
    }
  }

  private async setOrderCustomField(
    orderId: string,
    orderVersion: number,
    isAmberCountry: boolean,
    legalEntityCode: string,
    req?: any
  ): Promise<Order> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const response = await axios.post(
      `${config.apiUrl}/${config.projectKey}/orders/${orderId}`,
      {
        version: orderVersion,
        actions: [
          {
            action: "setCustomType",
            type: { key: "order-legal-entity-data", typeId: "type" },
            fields: {
              "isOrderFromAmberCountry": isAmberCountry,
              legalEntityCode,
            },
          },
        ],
      },
      { headers }
    );
    return response.data as Order;
  }

  async updateOrder(
    orderId: string,
    orderUpdateRequest: OrderUpdateRequest,
    req?: any
  ): Promise<Order> {
    const config = this.getConfig();
    const headers = await this.getAuthHeaders(req);
    const payload = {
      version: orderUpdateRequest.version,
      actions: orderUpdateRequest.actions,
    };
    try {
      const response = await axios.post(
        `${config.apiUrl}/${config.projectKey}/orders/${orderId}`,
        payload,
        { headers }
      );
      return response.data as Order;
    } catch (error: any) {
      if (error.response) {
        console.error(
          "[CommercetoolsOrderRepository] Update order error response:",
          JSON.stringify(error.response.data)
        );
      } else {
        console.error("[CommercetoolsOrderRepository] Update order error:", error);
      }
      throw error;
    }
  }
}
