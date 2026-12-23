// Load the OCR engine and English model from this deployment only for scans.
import { createWorker, OEM } from "tesseract.js";
import workerPath from "tesseract.js/dist/worker.min.js?url";
import core from "tesseract.js-core/tesseract-core-lstm.wasm.js?url";
import model from "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url";
export async function scanner() {
  const langPath = new URL(".", new URL(model, location.href)).href;
  return createWorker("eng", OEM.LSTM_ONLY, {
    langPath,
    workerPath,
    corePath: new URL(core, location.href).pathname,
    workerBlobURL: false,
    cacheMethod: "none",
    errorHandler: () => {},
  });
}
