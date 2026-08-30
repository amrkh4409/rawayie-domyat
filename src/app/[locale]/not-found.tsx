import Link from "next/link";
import { Compass, FileQuestion, Home } from "lucide-react";

export default function NotFound() {
  return (
    <main className="relative flex min-h-[75vh] w-full flex-col items-center justify-center px-4 py-16 text-center overflow-hidden">
      {/* Background radial atmosphere */}
      <div className="absolute inset-0 m-auto size-96 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-md mx-auto space-y-6">
        {/* Visual Badge Icon */}
        <div className="inline-flex size-24 rounded-3xl bg-primary/10 border border-primary/20 items-center justify-center text-primary shadow-lg mb-2">
          <FileQuestion className="size-12 stroke-[1.5]" />
        </div>

        {/* 404 Large Code */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-destructive/10 text-destructive text-xs font-bold border border-destructive/20 uppercase tracking-widest">
            <span>404 · Error</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-heading text-foreground">
            الصفحة غير موجودة
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            عذراً، يبدو أن الصفحة التي تبحث عنها قد تم نقلها أو حذفها، أو أن الرابط غير صحيح.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all hover:scale-105 active:scale-95"
          >
            <Home className="size-4" />
            <span>العودة للرئيسية</span>
          </Link>
          <Link
            href="/articles"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-border/80 bg-background px-7 py-3 text-sm font-semibold text-foreground hover:bg-accent transition-all hover:border-primary/40"
          >
            <Compass className="size-4 text-primary" />
            <span>تصفح المقالات</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
