import "dotenv/config";

async function main() {
  // Reference data (languages, taxonomy, goals, topics) is seeded in Phase 2.
  console.log("Seed stub: no reference data yet.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
