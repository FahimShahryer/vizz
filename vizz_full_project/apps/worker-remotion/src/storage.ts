// Upload rendered MP4s to MinIO via the S3 SDK.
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
  forcePathStyle: true, // required for MinIO
});

export async function uploadRender(
  localPath: string,
  generationId: string,
  quality: "preview" | "final",
): Promise<string> {
  const key = `renders/${generationId}/${quality}.mp4`;
  const body = fs.createReadStream(localPath);
  await s3.send(
    new PutObjectCommand({
      Bucket: config.rendersBucket,
      Key: key,
      Body: body,
      ContentType: "video/mp4",
    }),
  );
  const url = `${config.s3PublicUrl}/${config.rendersBucket}/${key}`;
  console.info(`storage: uploaded mp4 gen=${generationId} -> ${url}`);
  return url;
}

export async function uploadGif(
  localPath: string,
  generationId: string,
  quality: "preview" | "final",
): Promise<string> {
  const key = `renders/${generationId}/${quality}.gif`;
  const body = fs.createReadStream(localPath);
  await s3.send(
    new PutObjectCommand({
      Bucket: config.rendersBucket,
      Key: key,
      Body: body,
      ContentType: "image/gif",
    }),
  );
  const url = `${config.s3PublicUrl}/${config.rendersBucket}/${key}`;
  console.info(`storage: uploaded gif gen=${generationId} -> ${url}`);
  return url;
}
