# R2 Storage Configuration

The app automatically uploads all generated assets (weather scenes, infographics, and summaries) to Cloudflare R2 for preservation.

## Setup Instructions

### 1. Create an R2 Bucket

1. Log in to your [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Navigate to **R2** in the left sidebar
3. Click **Create bucket**
4. Choose a bucket name (e.g., `weather-assets`)
5. Select a location hint (optional)
6. Click **Create bucket**

### 2. Create API Tokens

1. In the R2 dashboard, click **Manage R2 API Tokens**
2. Click **Create API token**
3. Give it a name (e.g., "Weather App Upload")
4. Set permissions:
   - **Object Read & Write** for your bucket
5. Click **Create API token**
6. **Important:** Copy the credentials immediately (they won't be shown again):
   - Access Key ID
   - Secret Access Key
   - Account ID (shown at the top)

### 3. Configure Environment Variables

Add the following to your `.env` file:

```bash
# Cloudflare R2 Storage Configuration
EXPO_PUBLIC_R2_ACCOUNT_ID=your_account_id_here
EXPO_PUBLIC_R2_ACCESS_KEY_ID=your_access_key_id_here
EXPO_PUBLIC_R2_SECRET_ACCESS_KEY=your_secret_access_key_here
EXPO_PUBLIC_R2_BUCKET_NAME=your_bucket_name_here
EXPO_PUBLIC_R2_PUBLIC_URL=https://your-custom-domain.com  # Optional: custom domain for public access (defaults to https://brainivylabs.com)
```

### 4. Configure for EAS Builds

For cloud builds with EAS, add these secrets:

```bash
eas secret:create --scope project --name EXPO_PUBLIC_R2_ACCOUNT_ID --value "your_account_id" --type string --visibility sensitive
eas secret:create --scope project --name EXPO_PUBLIC_R2_ACCESS_KEY_ID --value "your_access_key_id" --type string --visibility sensitive
eas secret:create --scope project --name EXPO_PUBLIC_R2_SECRET_ACCESS_KEY --value "your_secret_access_key" --type string --visibility sensitive
eas secret:create --scope project --name EXPO_PUBLIC_R2_BUCKET_NAME --value "your_bucket_name" --type string --visibility sensitive
eas secret:create --scope project --name EXPO_PUBLIC_R2_PUBLIC_URL --value "https://your-custom-domain.com" --type string
```

The environment variables are already configured in `eas.json` to pick these up.

## How It Works

- **Automatic Upload**: After each successful generation (scene, infographic, or summary), the asset is automatically uploaded to R2
- **Non-Blocking**: Upload failures won't prevent the app from working - they're logged but don't interrupt the user experience
- **Organized Storage**: All assets are stored in the `weather-ai` folder with descriptive filenames:
  - Format: `weather-ai/<type>-<location>-<timestamp>-<code>.<ext>`
  - Example scene: `weather-ai/scene-new-york-ny-2025-01-01T12-30-00-000Z-A3B9X2.jpg`
  - Example infographic: `weather-ai/infographic-san-francisco-ca-2025-01-01T12-31-15-123Z-K8M4P1.jpg`
  - Example summary: `weather-ai/summary-chicago-il-2025-01-01T12-32-45-456Z-Q7R2V5.txt`
- **Unique Codes**: Each filename includes a 6-character random code to prevent conflicts
- **Metadata**: Each upload includes metadata about the asset (type, location, timestamp, art style, etc.)

## Making Bucket Public (Optional)

If you want the uploaded assets to be publicly accessible:

1. Go to your bucket in the Cloudflare R2 dashboard
2. Click **Settings**
3. Under **Public access**, click **Allow Access**
4. Configure a custom domain or use the R2.dev subdomain
5. Your assets will be accessible at: `https://<bucket-name>.r2.dev/weather-ai/<type>-<location>-<timestamp>-<code>.<ext>`

## Troubleshooting

- **Service not configured**: Check that all 4 environment variables are set correctly
- **Upload failures**: Check the console logs for detailed error messages
- **Permissions errors**: Ensure your API token has Read & Write permissions for the bucket
- **Invalid credentials**: Regenerate your API token if needed

## Cost

Cloudflare R2 offers:
- **Free tier**: 10 GB storage, 1 million Class A operations per month
- **No egress fees**: Free data transfer out
- Extremely cost-effective for this use case

