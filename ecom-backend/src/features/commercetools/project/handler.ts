import { GetProjectUseCase, GetProjectQrUseCase, RemoveQrUseCase } from "./service";
import { GetCategoryByIdUseCase } from "../category/use-cases/GetCategoryByIdUseCase";
import { Request, Response } from "express";
import axios from 'axios';
import { COMMERCETOOLS_CONSTANTS } from "../../../constants/commercetools.constants";
import { SnsDedupe } from "../../../utils/sns-dedupe";
const MessageValidator = require('sns-validator');

export class ProjectController {
  constructor(
    private getProjectUseCase: GetProjectUseCase,
    private getProjectQrUseCase: GetProjectQrUseCase,
    private getCategoryByIdUseCase: GetCategoryByIdUseCase,
    private removeQrUseCase: RemoveQrUseCase
  ) { }

  async getProject(req: Request, res: Response) {
    try {
      const project = await this.getProjectUseCase.execute(req);
      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      console.error("[ProjectController] getProject error:", error);
      res.status(500).json({
        error: "Failed to fetch project info",
        details: error instanceof Error ? error.message : error,
      });
    }
  }

  // Utilities
  private validator = new MessageValidator();
  private dedupe = new SnsDedupe();

  async handleMessage(req: Request, res: Response) {
    try {
      let body = req.body;

      // 1. Parsing & Validation Preparation
      // SNS Validator expects the raw body or a compliant JSON object.
      // If express.text() was used, body is a string.
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch (e) {
          console.error('[SNS] Failed to parse body');
          return res.status(400).send('Invalid JSON');
        }
      }

      // 2. Validate Signature
      // We verify the signature to ensure the message is from AWS SNS.
      try {
        await new Promise<void>((resolve, reject) => {
          this.validator.validate(body, (err: any) => {
            if (err) reject(err);
            else resolve();
          });
        });
      } catch (err) {
        console.error('[SNS] Signature Verification Failed:', err);
        return res.status(401).send('Signature Verification Failed');
      }

      const { SNS, RESOURCE_TYPES, MESSAGE_TYPES, CUSTOM_FIELDS } = COMMERCETOOLS_CONSTANTS;

      // 3. Deduplication
      // Use MessageId for standard SNS topics.
      const messageId = body.MessageId;
      if (messageId && this.dedupe.isDuplicate(messageId)) {
        console.log(`[SNS] Duplicate message detected (MessageId: ${messageId}). Ignoring.`);
        return res.status(200).send();
      }

      const messageType = req.headers[SNS.HEADER_MESSAGE_TYPE] as string;

      // 4. Handle Subscriptions
      if (messageType === SNS.TYPE_SUBSCRIPTION_CONFIRMATION || messageType === SNS.TYPE_UNSUBSCRIBE_CONFIRMATION) {
        console.log(`[SNS] Processing ${messageType}`);
        if (body.SubscribeURL) {
          await axios.get(body.SubscribeURL);
          console.log(`[SNS] Confirmed subscription via ${body.SubscribeURL}`);
        }
        return res.status(200).send();
      }

      // 5. Handle Notifications
      if (messageType === SNS.TYPE_NOTIFICATION) {
        const ctMessage = JSON.parse(body.Message);
        const resourceType = ctMessage.resource?.typeId;
        const categoryId = ctMessage.resource?.id;

        // Filter for Category only
        if (resourceType !== RESOURCE_TYPES.CATEGORY) {
          console.log(`[SNS] Ignoring ${resourceType} resource change.`);
          return res.status(200).send();
        }

        const eventType = ctMessage.type || ctMessage.notificationType;
        console.log(`[SNS] Processing ${eventType} for Category ID: ${categoryId}`);

        // A: Ignored Events
        if (eventType === MESSAGE_TYPES.RESOURCE_CREATED) {
          console.log(`[SNS] Skipping ResourceCreated. Waiting for CategoryCreated message...`);
          return res.status(200).send();
        }

        // B: Deletion Logic
        if (eventType === MESSAGE_TYPES.CATEGORY_DELETED || eventType === MESSAGE_TYPES.RESOURCE_DELETED) {
          console.log(`Deletion detected. Cleaning up QR for ID: ${categoryId}`);
          await this.removeQrUseCase.execute(categoryId);
          return res.status(200).send();
        }

        // C: Generation Logic
        let isQrJourneyEnabled = false;

        // 1. Check if the flag is in the message (Typical for CategoryCreated)
        if (ctMessage.category?.custom?.fields?.[CUSTOM_FIELDS.IS_QR_JOURNEY] === true) {
          console.log('Found QR flag in Category message.');
          isQrJourneyEnabled = true;
        }
        // 2. Check for specific Custom Field Change event
        else if (eventType === MESSAGE_TYPES.CATEGORY_CUSTOM_FIELD_CHANGED && ctMessage.name === CUSTOM_FIELDS.IS_QR_JOURNEY) {
          console.log(`Found QR flag update: ${ctMessage.value}`);
          isQrJourneyEnabled = ctMessage.value === true;
        }

        // 3. Fallback: Fetch full category if flag wasn't clear in message
        if (!isQrJourneyEnabled) {
          console.log(`[SNS] Flag not in message. Fetching full Category from API...`);
          try {
            const fullCategory = await this.getCategoryByIdUseCase.execute(categoryId);
            if (fullCategory?.custom?.fields?.[CUSTOM_FIELDS.IS_QR_JOURNEY] === true) {
              isQrJourneyEnabled = true;
            }
          } catch (fetchError: any) {
            console.error(`[SNS] Could not fetch Category ${categoryId}:`, fetchError.message);
          }
        }

        // 4. Trigger QR Generation
        if (isQrJourneyEnabled) {
          console.log(`QR TRIGGERING for Category: ${categoryId}`);
          await this.getProjectQrUseCase.execute(categoryId);
        } else {
          console.log('Conditions not met. QR Journey is disabled.');
        }
      }

      return res.status(200).send();
    } catch (error: any) {
      console.error('[ProjectController] General Error:', error.message);
      return res.status(200).send();
    }
  }
}
