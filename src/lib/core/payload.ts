import { z } from "zod";
import { ExtractionSchema } from "../ai/schemas";

/** Proposal.payload. Everything needed to write the entry on confirm, computed by code and shown to the person. */
export const ProposalPayloadSchema = z.object({
  source: z.enum(["text", "photo", "voice", "document"]),
  transcript: z.string().optional(),
  extraction: ExtractionSchema,
  order: z
    .object({
      vendor: z.string(),
      eta: z.string(),
      totalEur: z.number(),
      lines: z.array(
        z.object({
          item: z.string(),
          qty: z.number(),
          unit: z.string(),
          priceEur: z.number(),
          vendor: z.string(),
          onHand: z.number().optional(),
          reorderLevel: z.number().optional(),
        }),
      ),
    })
    .optional(),
  person: z.string().optional(), // absence: who is absent (first name)
  remind: z.object({ phone: z.string(), name: z.string(), text: z.string(), dueAt: z.string() }).optional(),
});
export type ProposalPayload = z.infer<typeof ProposalPayloadSchema>;
