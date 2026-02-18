export function getEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`CRITICAL: Missing required environment variable: ${name}`);
  }
  return value;
}
