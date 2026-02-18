import { SendEmailUseCase } from './SendEmailUseCase';
import { Email } from '../../domain/entities/Email';
import { TemplateRenderer } from '../../infrastructure/templates/TemplateRenderer';
import { awsSESConfig } from '../../../../config/aws-ses';
import {
  SHARE_TOKEN_EXPIRY_DAYS,
  EMAIL_CONFIG,
  ERROR_MESSAGES,
} from '../../../../constants/shareBasketConstants';

export interface ShareBasketEmailData {
  senderName: string;
  recipientEmail: string;
  recipientName?: string;
  message: string;
  shareUrl: string;
}

export class SendShareBasketEmailUseCase {
  constructor(
    private sendEmailUseCase: SendEmailUseCase,
    private templateRenderer: TemplateRenderer
  ) {}

  async execute(data: ShareBasketEmailData): Promise<void> {
    const { senderName, recipientEmail, recipientName, message, shareUrl } = data;

    // Validate email address
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
      throw new Error(ERROR_MESSAGES.INVALID_EMAIL);
    }

    // Sanitize inputs to prevent XSS
    const sanitizedSenderName = senderName.replace(/[<>]/g, '');
    const sanitizedRecipientName = recipientName ? recipientName.replace(/[<>]/g, '') : 'there';
    const sanitizedMessage = message.replace(/[<>]/g, '');

    // Render the share basket template
    const htmlContent = this.templateRenderer.render(EMAIL_CONFIG.TEMPLATE_NAME, {
      senderName: sanitizedSenderName,
      recipientName: sanitizedRecipientName,
      message: sanitizedMessage,
      shareUrl
    });

    // Create email subject
    const subject = `${senderName} has shared a basket with you`;

    // Create plain text version (fallback)
    const textContent = `
${sanitizedSenderName} has shared a basket with you!

Hi ${sanitizedRecipientName},

${sanitizedSenderName} has shared a basket with you for review.

${sanitizedMessage ? `Message: ${sanitizedMessage}` : ''}

View the basket: ${shareUrl}

You can customize the order from this basket or make changes before completing checkout.

This link will expire in ${SHARE_TOKEN_EXPIRY_DAYS} days.
    `.trim();

    // Create email entity
    const email = new Email(
      recipientEmail,
      awsSESConfig.senderEmail,
      subject,
      htmlContent,
      textContent
    );

    // Send email using generic use case
    await this.sendEmailUseCase.execute(email);
  }
}
