import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z.url().transform((value) => value.replace(/\/+$/, "")),
});

export type PublicEnv = {
  apiUrl: string;
};

let cached: PublicEnv | null = null;

export function publicEnv(): PublicEnv {
  if (!cached) {
    const parsed = envSchema.parse({
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    });
    cached = { apiUrl: parsed.NEXT_PUBLIC_API_URL };
  }
  return cached;
}
