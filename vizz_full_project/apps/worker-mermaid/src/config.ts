const required = (k: string): string => {
  const v = process.env[k];
  if (!v) throw new Error(`Missing required env var: ${k}`);
  return v;
};

export const config = {
  redisUrl: required("REDIS_URL"),
  databaseUrl: required("DATABASE_URL"),
  s3EndpointUrl: process.env.S3_ENDPOINT_URL ?? "http://minio:9000",
  s3Region: process.env.S3_REGION ?? "us-east-1",
  s3AccessKey: process.env.S3_ACCESS_KEY ?? "vizz",
  s3SecretKey: required("S3_SECRET_KEY"),
  s3PublicUrl: process.env.S3_PUBLIC_URL ?? "http://localhost:9000",
  rendersBucket: process.env.MINIO_RENDERS_BUCKET ?? "vizz-renders",
  consumerName: process.env.WORKER_CONSUMER_NAME ?? "worker-mermaid-1",
  puppeteerConfig:
    process.env.PUPPETEER_CONFIG ?? "/app/puppeteer-config.json",
};
