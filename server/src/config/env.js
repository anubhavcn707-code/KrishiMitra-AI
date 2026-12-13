import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  gnaniApiKey: (process.env.GNANI_API_KEY || '').trim(),
  gnaniBaseUrl: (process.env.GNANI_BASE_URL || 'https://api.vachana.ai').replace(/\/+$/, ''),
  clientOrigin:
    process.env.CLIENT_ORIGIN ||
    'https://hidden-cake-0919.anubhavcn707.workers.dev,http://localhost:5173',
};

export function getServiceStatus() {
  const hasMongo = Boolean(env.mongodbUri && !env.mongodbUri.includes('<username>'));
  const hasGnani = Boolean(env.gnaniApiKey && env.gnaniApiKey !== 'your_gnani_vachana_api_key_here');
  return {
    gnaniConfigured: hasGnani,
    gnaniBaseUrl: env.gnaniBaseUrl,
    mongodbConfigured: hasMongo,
    models: {
      stt: 'prisma-v3.0',
      llm: 'evon-v3.5',
      tts: 'timbre-v3.0',
    },
  };
}
