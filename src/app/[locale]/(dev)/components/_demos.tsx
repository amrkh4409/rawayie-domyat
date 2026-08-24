"use client";

import { useState } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { type DataTableColumn, DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { RowActions } from "@/components/shared/row-actions";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import type { ArticleStatus } from "@/types/api/enums";

export function ToastDemo() {
  return (
    <div className="gap-2 flex flex-wrap">
      <Button
        variant="outline"
        onClick={() => {
          toast.success("Saved / تم الحفظ");
        }}
      >
        success
      </Button>
      <Button
        variant="outline"
        onClick={() => {
          toast.error("Failed / فشل");
        }}
      >
        error
      </Button>
    </div>
  );
}

export function ConfirmDialogDemo() {
  const t = useTranslations("common");
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="destructive"
        onClick={() => {
          setOpen(true);
        }}
      >
        {t("actions.delete")}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        destructive
        title="Delete item? / حذف العنصر؟"
        description="This action cannot be undone."
        onConfirm={() => new Promise((resolve) => setTimeout(resolve, 800))}
      />
    </>
  );
}

export function LoadingButtonDemo() {
  const t = useTranslations("common.actions");
  const [loading, setLoading] = useState(false);

  return (
    <div className="gap-2 flex flex-wrap items-center">
      <Button
        loading={loading}
        onClick={() => {
          setLoading(true);
          setTimeout(() => {
            setLoading(false);
          }, 1500);
        }}
      >
        {loading ? t("loading") : t("save")}
      </Button>
      <Button variant="secondary">{t("cancel")}</Button>
    </div>
  );
}

interface DemoArticle {
  id: string;
  title: string;
  author: string;
  status: ArticleStatus;
  views: number;
}

const DEMO_ARTICLES: DemoArticle[] = [
  { id: "a1", title: "ميناء دمياط: تحديات الصيادين بعد التوسعة", author: "سارة المرسي", status: "PUBLISHED", views: 12450 },
  { id: "a2", title: "أثاث دمياط في سوق التصدير: قراءة في أرقام 2025", author: "محمد العشري", status: "PENDING_REVIEW", views: 8210 },
  { id: "a3", title: "حكايات من الحرفة: نقّاشو دمياط", author: "فاطمة الركابي", status: "DRAFT", views: 0 },
  { id: "a4", title: "رصيف الكورنيش بعد الترميم — صور", author: "أحمد زكي", status: "SCHEDULED", views: 3902 },
  { id: "a5", title: "جامعة الأزهر شعبة دمياط: أثرها على التعليم المحلي", author: "منى صلاح", status: "PUBLISHED", views: 15730 },
  { id: "a6", title: "بحيرة المنزلة: من الصيد إلى السياحة؟", author: "كريم عبد الله", status: "REJECTED", views: 0 },
  { id: "a7", title: "ليالي رمضان في شارع النيل", author: "هدى سمير", status: "ARCHIVED", views: 9877 },
  { id: "a8", title: "مصنعون شباب يعيدون اختراع المجالس", author: "طارق الجندي", status: "PUBLISHED", views: 6418 },
  { id: "a9", title: "مواصلات المدينة: أزمة قديمة بحلول جديدة", author: "سارة المرسي", status: "PENDING_REVIEW", views: 2140 },
  { id: "a10", title: "مكتبة دمياط العامة عاماً على الترقيم الإلكتروني", author: "محمد العشري", status: "PUBLISHED", views: 4460 },
];

const PAGE_SIZE = 4;

export function DataTableDemo() {
  const t = useTranslations("common.actions");
  const searchParams = useSearchParams();
  const [showLoading, setShowLoading] = useState(false);
  const [showEmpty, setShowEmpty] = useState(false);

  const totalPages = Math.ceil(DEMO_ARTICLES.length / PAGE_SIZE);
  const requestedPage = Number(searchParams.get("page") ?? "1") || 1;
  const page = Math.min(Math.max(1, requestedPage), totalPages);
  const rows = DEMO_ARTICLES.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: Array<DataTableColumn<DemoArticle>> = [
    {
      key: "title",
      header: "العنوان / Title",
      cardFullWidth: true,
      cell: (article) => (
        <span className="font-medium whitespace-normal">{article.title}</span>
      ),
    },
    {
      key: "author",
      header: "الكاتب / Author",
      cell: (article) => (
        <span className="text-muted-foreground">{article.author}</span>
      ),
    },
    {
      key: "status",
      header: "الحالة / Status",
      cell: (article) => <StatusBadge status={article.status} domain="article" />,
    },
    {
      key: "views",
      header: "المشاهدات / Views",
      hideInCard: true,
      cell: (article) => (
        <span className="tabular-nums text-muted-foreground">
          {new Intl.NumberFormat("ar-EG").format(article.views)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <div className="gap-2 flex flex-wrap">
        <Button
          size="sm"
          variant="outline"
          aria-pressed={showLoading}
          onClick={() => {
            setShowLoading((value) => !value);
          }}
        >
          loading: {showLoading ? "on" : "off"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          aria-pressed={showEmpty}
          onClick={() => {
            setShowEmpty((value) => !value);
          }}
        >
          empty: {showEmpty ? "on" : "off"}
        </Button>
      </div>

      <DataTable
        columns={columns}
        rows={showEmpty ? [] : rows}
        getRowId={(article) => article.id}
        isLoading={showLoading}
        skeletonRows={4}
        caption="DataTable demo / عرض تجريبي لجدول البيانات"
        empty={
          <EmptyState
            title="لا توجد مقالات / No articles yet"
            description="جرّب تعطيل وضع «empty» أو التنقل بين الصفحات."
          />
        }
        rowActions={(article) => (
          <RowActions
            actions={[
              {
                label: t("view"),
                icon: Eye,
                onSelect: () => {
                  toast.success(article.title);
                },
              },
              {
                label: t("edit"),
                icon: Pencil,
                onSelect: () => {
                  toast.success(`edit ${article.id}`);
                },
              },
              {
                label: t("delete"),
                icon: Trash2,
                destructive: true,
                onSelect: () => {
                  toast.error(`deleted ${article.id}`);
                },
              },
            ]}
          />
        )}
        pagination={<Pagination page={page} totalPages={totalPages} />}
      />
    </div>
  );
}
