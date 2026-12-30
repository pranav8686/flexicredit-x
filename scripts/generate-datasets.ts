import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import {
  CURATED_DEMO_SPECS,
  generateBundleFromSpec,
  generateSyntheticCohort,
} from "../packages/dataset-factory/src/index.js";

const outDir = resolve(process.cwd(), "datasets/fixtures");
mkdirSync(outDir, { recursive: true });

const curated = CURATED_DEMO_SPECS.map((spec) => generateBundleFromSpec(spec));
writeFileSync(resolve(outDir, "curated-demo-profiles.json"), JSON.stringify(curated, null, 2), "utf8");

const synDir = resolve(process.cwd(), "datasets/synthetic");
mkdirSync(synDir, { recursive: true });
const cohort500 = generateSyntheticCohort(500, 202612, 12);
writeFileSync(resolve(synDir, "cohort-500-summary.json"), JSON.stringify({
  seed: 202612,
  count: cohort500.length,
  monthsHistory: 12,
  generatedAt: new Date().toISOString(),
  note: "Synthetic benchmark cohort only. Does not represent real workers.",
}, null, 2), "utf8");

console.log(`Generated ${curated.length} curated profiles and ${cohort500.length} synthetic benchmark profiles.`);
