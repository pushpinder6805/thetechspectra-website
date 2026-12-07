import { ensureCatalogSeeded } from "@db/seed";

async function main() {
  await ensureCatalogSeeded();
  console.log("Seeded countries, services, packages, prices, and workflow templates.");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
