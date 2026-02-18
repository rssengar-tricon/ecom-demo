import { EmailRepository } from '../../domain/repositories/EmailRepository';
import { Email } from '../../domain/entities/Email';

export class SendEmailUseCase {
  constructor(private emailRepository: EmailRepository) {}

  async execute(email: Email): Promise<void> {
    await this.emailRepository.sendEmail(email);
  }
}
