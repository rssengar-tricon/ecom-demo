import axios from "axios";
import type { Project } from "./model";
import type { ProjectRepository } from "./repo";
import { BaseCommercetoolsRepository } from "../BaseCommercetoolsRepository";
import * as QRCode from 'qrcode';
import { COMMERCETOOLS_CONSTANTS } from "../../../constants/commercetools.constants";

export class CommercetoolsProjectRepository
  extends BaseCommercetoolsRepository
  implements ProjectRepository {
  async getProject(req?: any): Promise<Project> {
    const config = this.getConfig();
    const url = `${config.apiUrl}/${config.projectKey}`;
    const headers = await this.getAuthHeaders(req);
    const response = await axios.get(url, { headers });
    return response.data as Project;
  }

  /**
   * Helper to execute a function with strict optimistic locking retry.
   * Fetches fresh product data, checks idempotency, executes updates, and handles 409s.
   */
  private async executeWithRetry(
    fn: (product: any) => Promise<any>,
    checkIdempotency: (product: any) => boolean = () => false
  ) {
    const MAX_RETRIES = 5;
    let attempt = 0;
    while (attempt < MAX_RETRIES) {
      try {
        // 1. Always fetch fresh product version
        const config = this.getConfig();
        const headers = await this.getAuthHeaders();
        const productUrl = `${config.apiUrl}/${config.projectKey}/products/key=${config.qrProductKey}`;
        const { data: product } = await axios.get(productUrl, { headers });

        // 2. Check Idempotency (if already done, stop)
        if (checkIdempotency(product)) {
          console.log('Action already completed (idempotent). Skipping.');
          return product;
        }

        // 3. Execute Action
        return await fn(product);
      } catch (error: any) {
        // 4. Handle Concurrent Modification
        if (error.response?.status === 409) {
          attempt++;
          const delay = Math.pow(2, attempt) * 100; // Exponential backoff: 200, 400, 800...
          console.warn(`Conflict (409) detected. Retrying attempt ${attempt}/${MAX_RETRIES} in ${delay}ms...`);
          await new Promise(res => setTimeout(res, delay));
        } else {
          throw error; // Rethrow other errors
        }
      }
    }
    throw new Error(`Max retries (${MAX_RETRIES}) reached for product update.`);
  }

  async getProjectQr(categoryId: string): Promise<void> {
    const { DEFAULTS, ACTIONS, MIME_TYPES, RESOURCE_TYPES } = COMMERCETOOLS_CONSTANTS;
    const frontendUrl = process.env.FRONTEND_URL || DEFAULTS.FRONTEND_URL;
    const config = this.getConfig();
    const headers = await this.getAuthHeaders();

    try {

      // --- STEP 1: LINK CATEGORY (with Retry) ---
      let product = await this.executeWithRetry(
        async (freshProduct) => { // Action
          const response = await axios.post(
            `${config.apiUrl}/${config.projectKey}/products/${freshProduct.id}`,
            {
              version: freshProduct.version,
              actions: [{
                action: ACTIONS.ADD_TO_CATEGORY,
                category: { typeId: RESOURCE_TYPES.CATEGORY, id: categoryId },
                staged: true
              }]
            },
            { headers }
          );
          return response.data;
        },
        (freshProduct) => { // Idempotency Check
          return freshProduct.masterData?.staged?.categories?.some((c: any) => c.id === categoryId);
        }
      );

      // --- STEP 2: PREPARE DATA ---
      const categoryResponse = await axios.get(
        `${config.apiUrl}/${config.projectKey}/categories/${categoryId}`,
        { headers }
      );
      const categoryKey = categoryResponse.data.key;
      if (!categoryKey) throw new Error(`Category ${categoryId} is missing a 'key'.`);

      const uniqueLabel = `${categoryKey}|${categoryId}`;
      const targetUrl = `${frontendUrl}/${categoryKey}`;
      const qrCode = await QRCode.toDataURL(targetUrl);
      const base64Data = qrCode.replace(/^data:image\/png;base64,/, "");
      const imageBuffer = Buffer.from(base64Data, 'base64');

      // --- STEP 3: REMOVE OLD IMAGE (with Retry) ---
      // We need to refresh 'product' reference as it might have changed 
      product = await this.executeWithRetry(
        async (freshProduct) => {
          const mVariant = freshProduct.masterData?.staged?.masterVariant;
          const imgToRemove = mVariant?.images?.find((img: any) => img.label && img.label.includes(categoryId));

          if (!imgToRemove) return freshProduct; // Should be caught by idempotency, but safe backup

          const response = await axios.post(
            `${config.apiUrl}/${config.projectKey}/products/${freshProduct.id}`,
            {
              version: freshProduct.version,
              actions: [{
                action: ACTIONS.REMOVE_IMAGE,
                variantId: mVariant.id,
                imageUrl: imgToRemove.url
              }]
            },
            { headers }
          );
          return response.data;
        },
        (freshProduct) => {
          // Idempotent if NO image with that label exists
          const mVariant = freshProduct.masterData?.staged?.masterVariant;
          return !mVariant?.images?.some((img: any) => img.label && img.label.includes(categoryId));
        }
      );

      // --- STEP 4: UPLOAD NEW IMAGE (Atomic-ish) ---
      // Binary upload doesn't take version, so no optimistic locking needed here directly,
      // BUT the subsequent label update DOES needed it.
      const uploadResponse = await axios.post(
        `${config.apiUrl}/${config.projectKey}/products/${product.id}/images`,
        imageBuffer,
        {
          headers: { ...headers, 'Content-Type': MIME_TYPES.PNG },
          params: { filename: `${categoryKey}.png` }
        }
      );

      // The product version has changed due to upload. We use the response from upload.
      let updatedProduct = uploadResponse.data;

      // --- STEP 5: SET LABEL (with Retry) ---
      await this.executeWithRetry(
        async (freshProduct) => {
          // Note: In a high-concurrency partial failure, we might re-upload image? 
          // Better to just try setting label on the *latest* image.
          const nMasterVariant = freshProduct.masterData?.staged?.masterVariant;
          const lastImage = nMasterVariant.images[nMasterVariant.images.length - 1];

          // If the last image already has the label, we are good.
          if (lastImage.label === uniqueLabel) return freshProduct;

          const response = await axios.post(
            `${config.apiUrl}/${config.projectKey}/products/${freshProduct.id}`,
            {
              version: freshProduct.version,
              actions: [{
                action: ACTIONS.SET_IMAGE_LABEL,
                variantId: nMasterVariant.id,
                imageUrl: lastImage.url,
                label: uniqueLabel
              }]
            },
            { headers }
          );
          return response.data;
        },
        (freshProduct) => {
          const nMasterVariant = freshProduct.masterData?.staged?.masterVariant;
          // Check if ANY image has the correct label (assuming we only want one)
          return nMasterVariant.images?.some((img: any) => img.label === uniqueLabel);
        }
      );

      console.log(`Success: QR generated with label: ${uniqueLabel}`);

    } catch (err: any) {
      console.error('QR Process Failed:', err.response?.data || err.message);
      throw new Error('Failed to automate QR process');
    }
  }

  async removeQrCodeByLabel(categoryId: string): Promise<void> {
    const { ACTIONS } = COMMERCETOOLS_CONSTANTS;
    const config = this.getConfig();
    const headers = await this.getAuthHeaders();

    try {
      await this.executeWithRetry(
        async (freshProduct) => {
          const masterVariant = freshProduct.masterData.staged.masterVariant;
          const imageToRemove = masterVariant.images?.find((img: any) => img.label && img.label.includes(categoryId));

          if (!imageToRemove) return freshProduct;

          console.log(`Found image with ID ${categoryId} in label: ${imageToRemove.label}`);
          const response = await axios.post(
            `${config.apiUrl}/${config.projectKey}/products/${freshProduct.id}`,
            {
              version: freshProduct.version,
              actions: [{
                action: ACTIONS.REMOVE_IMAGE,
                variantId: masterVariant.id,
                imageUrl: imageToRemove.url
              }]
            },
            { headers }
          );
          console.log(`QR code for Category ${categoryId} removed.`);
          return response.data;
        },
        (freshProduct) => {
          // Idempotent if no image found
          const masterVariant = freshProduct.masterData.staged.masterVariant;
          return !masterVariant.images?.some((img: any) => img.label && img.label.includes(categoryId));
        }
      );
    } catch (error) {
      console.warn(`Remove QR failed or nothing to remove for ${categoryId}`);
    }
  }
}
