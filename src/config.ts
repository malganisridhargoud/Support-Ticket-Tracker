interface AppConfig {
  databaseUrl: string;
  jwtSecret: string;
  businessTimezone: string;
  businessHourStart: number;
  businessHourEnd: number;
  port: number;
}

function getEnv(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function getEnvInt(key: string, fallback: number): number {
  const value = process.env[key];
  if (value === undefined) return fallback;
  const parsed = parseInt(value, 10);
  if (isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be a number, got: ${value}`);
  }
  return parsed;
}

export const config: AppConfig = {
  databaseUrl: getEnv("DATABASE_URL"),
  jwtSecret: getEnv("JWT_SECRET"),
  businessTimezone: getEnv("BUSINESS_TIMEZONE", "Asia/Kolkata"),
  businessHourStart: getEnvInt("BUSINESS_HOUR_START", 9),
  businessHourEnd: getEnvInt("BUSINESS_HOUR_END", 18),
  port: getEnvInt("PORT", 4000),
};
