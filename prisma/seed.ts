import "dotenv/config";

import { createPrismaClient } from "../src/server/db/create-prisma-client";
import { seedReferenceData } from "../src/server/modules/catalog/seed-reference-data";

async function main() {
  const prisma = createPrismaClient();

  try {
    const counts = await seedReferenceData(prisma);
    console.log(
      `Seeded reference data: ${counts.languages} languages, ${counts.skills} skills, ${counts.objectives} objectives, ${counts.goals} goals, ${counts.topics} topics, ${counts.diagnosticCards} diagnostic cards, ${counts.practiceCards} practice cards.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
