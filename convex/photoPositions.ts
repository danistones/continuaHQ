import { v } from "convex/values";

// Percent of the available pan distance after the image covers the frame.
const position = v.object({ x: v.number(), y: v.number(), zoom: v.number() });
export const photoPositions = v.object({
  flyer: position,
  qr: position,
  form: position,
});
