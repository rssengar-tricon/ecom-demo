// @ts-nocheck
import * as fs from 'fs';
import * as path from 'path';
import * as Handlebars from 'handlebars';

export class TemplateRenderer {
  private templatesPath: string;
  private icons: any;

  constructor() {
    this.templatesPath = __dirname;

    // Load Base64 icons for email embedding (fallback to {} if missing so server still starts)
    const iconsPath = path.join(__dirname, 'assets', 'icons-base64.json');
    try {
      this.icons = fs.existsSync(iconsPath)
        ? JSON.parse(fs.readFileSync(iconsPath, 'utf8'))
        : {};
    } catch {
      this.icons = {};
    }

    // Register helper to get Base64 icon (fallback; many email clients block data: URIs)
    const icons = this.icons;
    Handlebars.registerHelper('getIcon', function(category: string, name: string) {
      return icons[category]?.[name] || '';
    });

    // Preferred: absolute icon URL so email clients can load images (no blocking)
    Handlebars.registerHelper('getIconUrl', function(category: string, name: string, options: any) {
      const root = options && options.data && options.data.root;
      const base = (root && root.baseUrl) ? String(root.baseUrl).replace(/\/$/, '') : '';
      if (!base) return '';
      return `${base}/api/email/icons/${category}/${name}.svg`;
    });

    // Register helper to convert URLs to clickable links and line breaks to <br>
    Handlebars.registerHelper('linkify', function(text: string) {
      if (!text) return '';
      
      // First convert line breaks to <br> tags
      let formattedText = text.replace(/\n/g, '<br>');
      
      // Convert URLs to clickable links
      const urlRegex = /(https?:\/\/[^\s]+)/g;
      formattedText = formattedText.replace(urlRegex, '<a href="$1" style="color: #0066cc; text-decoration: underline;">$1</a>');
      
      return new Handlebars.SafeString(formattedText);
    });
    
    Handlebars.registerHelper('gt', function(a: number, b: number) {
        return a > b;
    });

    Handlebars.registerHelper('eq', function(a: any, b: any) {
        return a === b;
    });

    // Helper for checking if a string contains another string
    Handlebars.registerHelper('contains', function(str: string, substring: string) {
        if (!str || !substring) return false;
        return str.toLowerCase().includes(substring.toLowerCase());
    });

    // Helper for logical OR
    Handlebars.registerHelper('or', function(...args: any[]) {
        // Remove the last argument which is the Handlebars options object
        const values = args.slice(0, -1);
        return values.some(val => !!val);
    });

    // Helper for logical AND
    Handlebars.registerHelper('and', function(...args: any[]) {
        // Remove the last argument which is the Handlebars options object
        const values = args.slice(0, -1);
        return values.every(val => !!val);
    });

    // Helper to format price from centAmount
    Handlebars.registerHelper('formatPrice', function(centAmount: number, currencyCode: string) {
        if (typeof centAmount !== 'number') return '';
        
        const amount = centAmount / 100;
        const currencySymbols: Record<string, string> = {
          'USD': '$',
          'EUR': '€',
          'GBP': '£',
          'INR': '₹'
        };
        
        const symbol = currencySymbols[currencyCode] || currencyCode;
        return `${symbol}${amount.toFixed(2)}`;
    });
  }

  /** For debug: path and loaded icon keys (to verify icons-base64.json is found). */
  getIconsDiagnostic(): { iconsPath: string; fileExists: boolean; categoryKeys: Record<string, string[]> } {
    const iconsPath = path.join(__dirname, 'assets', 'icons-base64.json');
    const fileExists = fs.existsSync(iconsPath);
    const categoryKeys: Record<string, string[]> = {};
    if (this.icons && typeof this.icons === 'object') {
      for (const k of Object.keys(this.icons)) {
        categoryKeys[k] = Object.keys(this.icons[k] || {});
      }
    }
    return { iconsPath, fileExists, categoryKeys };
  }

  /**
   * Renders a template with the provided data using Handlebars
   */
  render(templateName: string, data: Record<string, any>): string {
    const templatePath = path.join(this.templatesPath, `${templateName}.html`);
    
    if (!fs.existsSync(templatePath)) {
      throw new Error(`Template not found: ${templateName}`);
    }

    const templateSource = fs.readFileSync(templatePath, 'utf-8');
    const template = Handlebars.compile(templateSource);
    
    return template(data);
  }
}
