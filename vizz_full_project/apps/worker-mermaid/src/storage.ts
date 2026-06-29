// Mermaid renders are PNGs.
import fs from "node:fs";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { config } from "./config";

const s3 = new S3Client({
  endpoint: config.s3EndpointUrl,
  region: config.s3Region,
  credentials: {
    accessKeyId: config.s3AccessKey,
    secretAccessKey: config.s3SecretKey,
  },
  forcePathStyle: true,
});

export async function uploadDiagram(
  localPath: string,
  generationId: string,
  quality: "preview" | "final",
): Promise<string> {
  const key = `renders/${generationId}/${quality}.png`;
  const body = fs.createReadStream(localPath);
  await s3.send(
    new PutObjectCommand({
      Bucket: config.rendersBucket,
      Key: key,
      Body: body,
      ContentType: "image/png",
    }),
  );
  const url = `${config.s3PublicUrl}/${config.rendersBucket}/${key}`;
  console.info(`storage: uploaded gen=${generationId} -> ${url}`);
  return url;
}
