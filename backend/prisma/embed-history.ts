import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { embedMany } from 'ai';
import { redact } from '../src/common/redact.js';
import { parseEnv } from '../src/config/env.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL,
  ModelRegistry,
} from '../src/integrations/ai/model-registry.js';

// Prepares the past cases for search. Safe to repeat: it only handles cases without a vector.

const BATCH = 50;
const env = parseEnv(process.env);
const model = new ModelRegistry(env).embedding();
if (!model) throw new Error('Set GEMINI_API_KEY in backend/.env first');
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
});

try {
  let done = 0;
  for (;;) {
    const rows = await prisma.historicalGrievance.findMany({
      where: {
        // The search never shows protected cases, so their text goes to no model.
        sensitive: false,
        identityHiding: false,
        OR: [
          { embeddingModel: null },
          { embeddingModel: { not: EMBEDDING_MODEL } },
        ],
      },
      select: { id: true, complaintText: true },
      take: BATCH,
    });
    if (rows.length === 0) break;
    const { embeddings } = await embedMany({
      model,
      values: rows.map((row) => redact(row.complaintText)),
      providerOptions: {
        google: { outputDimensionality: EMBEDDING_DIMENSIONS },
      },
    });
    await prisma.$transaction(
      rows.map(
        (row, index) => prisma.$executeRaw`
          UPDATE mock_grievance_history
          SET embedding = ${JSON.stringify(embeddings[index])}::vector,
              "embeddingModel" = ${EMBEDDING_MODEL}
          WHERE grievance_id = ${row.id}`,
      ),
    );
    done += rows.length;
    console.log(`Prepared ${done} past cases.`);
  }
} finally {
  await prisma.$disconnect();
}
