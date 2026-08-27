/* eslint-disable react-hooks/set-state-in-effect -- initial state derivation */
"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import { verifyEmail } from "@/lib/api/auth";

export function VerifyEmailHandler() {
  const t = useTranslations("auth.verifyEmail");
  const token = useSearchParams().get("token");
  const [status, setStatus] = useState<"verifying" | "success" | "error">(
    "verifying",
  );

  useEffect(() => {
    if (!token) {
      setStatus("error");
      return;
    }
    let cancelled = false;
    verifyEmail({ token })
      .then(() => { if (!cancelled) setStatus("success"); })
      .catch(() => { if (!cancelled) setStatus("error"); });
    return () => { cancelled = true; };
  }, [token]);

  if (status === "verifying") return <p>{t("verifying")}</p>;
  if (status === "success") return <p>{t("success")}</p>;
  return <p>{t("invalidToken")}</p>;
}
