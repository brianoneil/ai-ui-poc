/**
 * R2 Upload Service
 * 
 * Handles uploading generated images to Cloudflare R2 storage for preservation.
 * R2 is S3-compatible, so we use the AWS SDK v3.
 */

import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { Buffer } from 'buffer';

// R2 configuration from environment variables
const R2_ACCOUNT_ID = process.env.EXPO_PUBLIC_R2_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = process.env.EXPO_PUBLIC_R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.EXPO_PUBLIC_R2_SECRET_ACCESS_KEY;
const R2_BUCKET_NAME = process.env.EXPO_PUBLIC_R2_BUCKET_NAME;
const R2_PUBLIC_URL = process.env.EXPO_PUBLIC_R2_PUBLIC_URL || 'https://brainivylabs.com';

// R2 endpoint format: https://<account_id>.r2.cloudflarestorage.com
const R2_ENDPOINT = R2_ACCOUNT_ID ? `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : undefined;

export interface UploadResult {
  success: boolean;
  url?: string;
  key?: string;
  error?: string;
}

export interface UploadMetadata {
  type: 'scene' | 'infographic' | 'summary' | 'video';
  location: string;
  timestamp: string;
  artStyle?: string;
  [key: string]: string | undefined;
}

class R2UploadService {
  private s3Client: S3Client | null = null;
  private isConfigured: boolean = false;

  constructor() {
    this.initialize();
  }

  /**
   * Initialize the S3 client for R2
   */
  private initialize() {
    // Check if all required environment variables are present
    if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME || !R2_ENDPOINT) {
      console.warn('⚠️ R2 upload service not configured - missing environment variables');
      console.warn('Required: EXPO_PUBLIC_R2_ACCOUNT_ID, EXPO_PUBLIC_R2_ACCESS_KEY_ID, EXPO_PUBLIC_R2_SECRET_ACCESS_KEY, EXPO_PUBLIC_R2_BUCKET_NAME');
      this.isConfigured = false;
      return;
    }

    try {
      this.s3Client = new S3Client({
        region: 'auto', // R2 uses 'auto' for region
        endpoint: R2_ENDPOINT,
        credentials: {
          accessKeyId: R2_ACCESS_KEY_ID,
          secretAccessKey: R2_SECRET_ACCESS_KEY,
        },
      });

      this.isConfigured = true;
      console.log('✅ R2 upload service initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize R2 upload service:', error);
      this.isConfigured = false;
    }
  }

  /**
   * Check if the service is configured and ready to upload
   */
  public isReady(): boolean {
    return this.isConfigured && this.s3Client !== null;
  }

  /**
   * Upload an image to R2
   * @param imageData - Base64 encoded image data
   * @param mimeType - Image MIME type (e.g., 'image/jpeg', 'image/png')
   * @param metadata - Additional metadata about the image
   * @returns Upload result with URL and key
   */
  public async uploadImage(
    imageData: string,
    mimeType: string,
    metadata: UploadMetadata
  ): Promise<UploadResult> {
    if (!this.isReady()) {
      console.warn('⚠️ R2 upload skipped - service not configured');
      return {
        success: false,
        error: 'R2 upload service not configured',
      };
    }

    try {
      // Convert base64 to buffer
      const buffer = Buffer.from(imageData, 'base64');

      // Generate unique key with type, location, timestamp, and random code
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const extension = mimeType.split('/')[1] || 'jpg';
      const sanitizedLocation = metadata.location.replace(/[^a-zA-Z0-9-_]/g, '-').toLowerCase();
      // Generate 6-character random code (alphanumeric)
      const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      const key = `weather-ai/${metadata.type}-${sanitizedLocation}-${timestamp}-${randomCode}.${extension}`;

      // Prepare metadata for S3
      const s3Metadata: Record<string, string> = {};
      Object.entries(metadata).forEach(([k, v]) => {
        if (v !== undefined) {
          // S3 metadata keys must be lowercase and contain only alphanumeric characters and hyphens
          const sanitizedKey = k.toLowerCase().replace(/[^a-z0-9-]/g, '-');
          s3Metadata[sanitizedKey] = String(v);
        }
      });

      console.log(`📤 Uploading ${metadata.type} image to R2...`);
      console.log(`   Key: ${key}`);
      console.log(`   Size: ${(buffer.length / 1024).toFixed(2)} KB`);

      // Upload to R2
      const command = new PutObjectCommand({
        Bucket: R2_BUCKET_NAME!,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
        Metadata: s3Metadata,
      });

      await this.s3Client!.send(command);

      // Construct public URL using custom domain
      const publicUrl = `${R2_PUBLIC_URL}/${key}`;

      console.log('✅ Image uploaded successfully to R2');
      console.log(`   URL: ${publicUrl}`);

      return {
        success: true,
        url: publicUrl,
        key,
      };
    } catch (error) {
      console.error('❌ Failed to upload image to R2:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Upload video to R2 by downloading from URL and re-uploading
   * @param videoUrl - URL of the video to download and upload
   * @param metadata - Additional metadata
   * @returns Upload result with URL and key
   */
  public async uploadVideo(
    videoUrl: string,
    metadata: UploadMetadata
  ): Promise<UploadResult> {
    if (!this.isReady()) {
      console.warn('⚠️ R2 upload skipped - service not configured');
      return {
        success: false,
        error: 'R2 upload service not configured',
      };
    }

    try {
      console.log('📤 Downloading and uploading video to R2...');
      console.log(`   Source URL: ${videoUrl}`);

      // Download video from URL
      // Note: In React Native, we can't use blob.arrayBuffer(), so we read as base64
      const response = await fetch(videoUrl);
      if (!response.ok) {
        throw new Error(`Failed to download video: ${response.statusText}`);
      }

      // Get video as blob
      const videoBlob = await response.blob();
      
      // Convert blob to buffer using FileReader (React Native compatible)
      const videoBuffer = await new Promise<Buffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (reader.result) {
            // Convert base64 data URL to buffer
            const base64 = (reader.result as string).split(',')[1];
            resolve(Buffer.from(base64, 'base64'));
          } else {
            reject(new Error('Failed to read video blob'));
          }
        };
        reader.onerror = reject;
        reader.readAsDataURL(videoBlob);
      });

      // Generate unique key
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const sanitizedLocation = metadata.location.replace(/[^a-zA-Z0-9-_]/g, '-').toLowerCase();
      const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      const key = `weather-ai/${metadata.type}-${sanitizedLocation}-${timestamp}-${randomCode}.mp4`;

      // Prepare metadata for S3
      const s3Metadata: Record<string, string> = {};
      Object.entries(metadata).forEach(([k, v]) => {
        if (v !== undefined) {
          const sanitizedKey = k.toLowerCase().replace(/[^a-z0-9-]/g, '-');
          s3Metadata[sanitizedKey] = String(v);
        }
      });

      console.log(`   Key: ${key}`);
      console.log(`   Size: ${(videoBuffer.length / 1024 / 1024).toFixed(2)} MB`);

      // Upload to R2
      const command = new PutObjectCommand({
        Bucket: R2_BUCKET_NAME!,
        Key: key,
        Body: videoBuffer,
        ContentType: 'video/mp4',
        Metadata: s3Metadata,
      });

      await this.s3Client!.send(command);

      // Construct public URL using custom domain
      const publicUrl = `${R2_PUBLIC_URL}/${key}`;

      console.log('✅ Video uploaded successfully to R2');
      console.log(`   URL: ${publicUrl}`);

      return {
        success: true,
        url: publicUrl,
        key,
      };
    } catch (error) {
      console.error('❌ Failed to upload video to R2:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Upload text content (like weather summaries) to R2
   * @param textContent - The text to upload
   * @param metadata - Additional metadata
   * @returns Upload result with URL and key
   */
  public async uploadText(
    textContent: string,
    metadata: UploadMetadata
  ): Promise<UploadResult> {
    if (!this.isReady()) {
      console.warn('⚠️ R2 upload skipped - service not configured');
      return {
        success: false,
        error: 'R2 upload service not configured',
      };
    }

    try {
      // Generate unique key with type, location, timestamp, and random code
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const sanitizedLocation = metadata.location.replace(/[^a-zA-Z0-9-_]/g, '-').toLowerCase();
      // Generate 6-character random code (alphanumeric)
      const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      const key = `weather-ai/${metadata.type}-${sanitizedLocation}-${timestamp}-${randomCode}.txt`;

      // Prepare metadata for S3
      const s3Metadata: Record<string, string> = {};
      Object.entries(metadata).forEach(([k, v]) => {
        if (v !== undefined) {
          const sanitizedKey = k.toLowerCase().replace(/[^a-z0-9-]/g, '-');
          s3Metadata[sanitizedKey] = String(v);
        }
      });

      console.log(`📤 Uploading ${metadata.type} text to R2...`);
      console.log(`   Key: ${key}`);
      console.log(`   Length: ${textContent.length} characters`);

      // Upload to R2
      const command = new PutObjectCommand({
        Bucket: R2_BUCKET_NAME!,
        Key: key,
        Body: textContent,
        ContentType: 'text/plain; charset=utf-8',
        Metadata: s3Metadata,
      });

      await this.s3Client!.send(command);

      const publicUrl = `https://${R2_BUCKET_NAME}.r2.dev/${key}`;

      console.log('✅ Text uploaded successfully to R2');
      console.log(`   URL: ${publicUrl}`);

      return {
        success: true,
        url: publicUrl,
        key,
      };
    } catch (error) {
      console.error('❌ Failed to upload text to R2:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

// Export singleton instance
export const r2UploadService = new R2UploadService();

