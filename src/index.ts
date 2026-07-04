import { Worker } from "@notionhq/workers";
import { registerInspectVideoEvidenceTool } from "./tools/inspectVideoEvidence.js";

const worker = new Worker();
export default worker;

registerInspectVideoEvidenceTool(worker);
