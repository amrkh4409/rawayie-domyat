"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { useState, useTransition } from "react";

import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { usePathname, useRouter } from "@/i18n/navigation";

export function SearchForm() {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [inputValue, setInputValue] = useState(searchParams.get("q") ?? "");
  const [isPending, startTransition] = useTransition();

  function updateQuery(value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set("q", value);
    } else {
      params.delete("q");
    }
    params.delete("page");
    
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  const debouncedSearch = useDebouncedCallback((value: string) => {
    updateQuery(value || null);
  }, 400);

  function handleChange(value: string) {
    setInputValue(value);
    debouncedSearch(value);
  }

  function handleClear() {
    setInputValue("");
    updateQuery(null);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    updateQuery(inputValue.trim() || null);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      updateQuery(inputValue.trim() || null);
    }
  }

  return (
    <div className="relative w-full max-w-xl">
      <form onSubmit={handleSubmit}>
        <div className="flex items-center gap-2 rounded-2xl border bg-card/90 backdrop-blur-xs px-4 py-2.5 shadow-xs transition-all duration-300 border-border/70 hover:border-primary/40 focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/20">
          <Search className="size-4 text-primary/70 shrink-0" />
          <input
            type="text"
            value={inputValue}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t("search.placeholder")}
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none min-w-0 w-full"
            dir="auto"
          />
          {inputValue && (
            <button
              type="button"
              onClick={handleClear}
              className="text-muted-foreground hover:text-foreground transition-colors shrink-0 text-xs w-5 h-5 flex items-center justify-center rounded-full hover:bg-muted cursor-pointer"
              aria-label={t("common.actions.clearSearch")}
            >
              ✕
            </button>
          )}
        </div>
      </form>
      {isPending && (
        <span className="absolute -bottom-6 start-4 text-xs text-primary animate-pulse">
          {t("common.actions.loading")}
        </span>
      )}
    </div>
  );
}
