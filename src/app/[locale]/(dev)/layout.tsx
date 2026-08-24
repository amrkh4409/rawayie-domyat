import { notFound } from "next/navigation";

/** Dev-only visual checks — this whole route group 404s in production. */
export const dynamic = "force-dynamic";

export default function DevLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return children;
}
