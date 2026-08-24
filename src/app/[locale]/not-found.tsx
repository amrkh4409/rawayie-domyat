import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-bold">404</h1>
      <p className="text-muted-foreground">
        الصفحة غير موجودة · Page not found
      </p>
      <Link href="/" className="text-primary underline">
        العودة إلى الرئيسية / Back to homepage
      </Link>
    </main>
  );
}
