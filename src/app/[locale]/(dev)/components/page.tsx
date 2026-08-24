import { ChevronLeft, Plus } from "lucide-react";
import { setRequestLocale } from "next-intl/server";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { DirectionalIcon } from "@/components/shared/directional-icon";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Pagination } from "@/components/shared/pagination";
import { RoleBadge, StatusBadge } from "@/components/shared/status-badge";
import {
  ArticleCardSkeletonGrid,
  ListSkeleton,
  TableSkeleton,
} from "@/components/shared/skeletons";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import {
  ARTICLE_STATUSES,
  COMMENT_STATUSES,
  USER_ROLES,
} from "@/types/api/enums";

import {
  ConfirmDialogDemo,
  DataTableDemo,
  LoadingButtonDemo,
  ToastDemo,
} from "./_demos";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </h2>
      <Separator />
      {children}
    </section>
  );
}

export default async function ComponentsDevPage({
  params,
}: PageProps<"/[locale]/components">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="max-w-4xl space-y-12 px-6 py-10 mx-auto">
      <header className="flex items-center justify-between">
        <h1 className="heading">Dev · Components</h1>
        <ThemeToggle />
      </header>

      <Section title="StatusBadge — all ArticleStatus + CommentStatus">
        <div className="gap-2 flex flex-wrap">
          {ARTICLE_STATUSES.map((status) => (
            <StatusBadge key={status} status={status} domain="article" />
          ))}
          {COMMENT_STATUSES.map((status) => (
            <StatusBadge key={status} status={status} domain="comment" />
          ))}
        </div>
      </Section>

      <Section title="RoleBadge — all roles">
        <div className="gap-2 flex flex-wrap">
          {USER_ROLES.map((role) => (
            <RoleBadge key={role} role={role} />
          ))}
        </div>
      </Section>

      <Section title="Buttons">
        <div className="gap-2 flex flex-wrap items-center">
          <Button>default</Button>
          <Button variant="secondary">secondary</Button>
          <Button variant="outline">outline</Button>
          <Button variant="ghost">ghost</Button>
          <Button variant="destructive">destructive</Button>
          <Button size="sm">small</Button>
          <Button disabled>disabled</Button>
          <Button>
            <Plus /> icon
          </Button>
          <DirectionalIcon icon={ChevronLeft} className="size-4" />
          <span className="text-xs text-muted-foreground">flips in RTL</span>
        </div>
        <LoadingButtonDemo />
      </Section>

      <Section title="Inputs">
        <div className="max-w-md gap-4 grid">
          <div className="gap-2 grid">
            <Label htmlFor="dev-search">{locale === "ar" ? "بحث" : "Search"}</Label>
            <Input id="dev-search" placeholder="…" />
          </div>
          <div className="gap-2 grid">
            <Label htmlFor="dev-bio">Textarea</Label>
            <Textarea id="dev-bio" rows={3} />
          </div>
          <Select>
            <SelectTrigger aria-label="select">
              <SelectValue placeholder="…" />
            </SelectTrigger>
            <SelectContent>
              {USER_ROLES.map((role) => (
                <SelectItem key={role} value={role}>
                  {role}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Section>

      <Section title="Card + Tabs">
        <Tabs defaultValue="one">
          <TabsList>
            <TabsTrigger value="one">one</TabsTrigger>
            <TabsTrigger value="two">two</TabsTrigger>
          </TabsList>
          <TabsContent value="one">
            <Card>
              <CardHeader>
                <CardTitle>Title</CardTitle>
                <CardDescription>Description</CardDescription>
              </CardHeader>
              <CardContent>Content</CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="two">
            <p className="text-sm text-muted-foreground">Second tab</p>
          </TabsContent>
        </Tabs>
      </Section>

      <Section title="Table + Avatar + Alert">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="gap-2 flex items-center">
                <Avatar className="size-6">
                  <AvatarFallback>RD</AvatarFallback>
                </Avatar>
                demo
              </TableCell>
              <TableCell>
                <RoleBadge role="EDITOR" />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <Alert>
          <AlertTitle>Heads up</AlertTitle>
          <AlertDescription>Alert description text.</AlertDescription>
        </Alert>
      </Section>

      <Section title="Skeletons (§18 grid / §25 table)">
        <ArticleCardSkeletonGrid count={3} />
        <TableSkeleton rows={3} columns={4} />
        <ListSkeleton rows={2} />
      </Section>

      <Section title="EmptyState / ErrorState">
        <EmptyState
          title="No articles yet"
          description="Published articles will appear here."
          action={
            <Button variant="outline" size="sm">
              <Plus /> Add
            </Button>
          }
        />
        <ErrorState message="Request failed / فشل الطلب" />
      </Section>

      <Section title="Pagination (paged §34 / load-more §39.10)">
        <Pagination page={2} totalPages={5} />
        <Pagination page={1} />
      </Section>

      <Section title="DataTable — responsive · empty · loading · pagination · row actions">
        <DataTableDemo />
      </Section>

      <Section title="Toaster / ConfirmDialog">
        <ToastDemo />
        <ConfirmDialogDemo />
      </Section>
    </div>
  );
}
