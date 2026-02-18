export class Email {
  constructor(
    public readonly to: string,
    public readonly from: string,
    public readonly subject: string,
    public readonly htmlContent: string,
    public readonly textContent?: string
  ) {
    this.validateEmail(to);
    this.validateEmail(from);
  }

  private validateEmail(email: string): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new Error(`Invalid email address: ${email}`);
    }
  }
}
