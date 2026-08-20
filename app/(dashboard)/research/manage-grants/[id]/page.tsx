"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { format, parseISO } from "date-fns";
import {
  Calendar,
  Clock,
  ArrowLeft,
  ChevronLeft,
  Banknote,
  GraduationCap,
  Layers,
  CheckCircle2,
  FileText,
  Share2,
  ShieldAlert,
  Edit,
  ExternalLink,
  Settings,
  ShieldCheck,
  Building2,
  Info,
} from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PageContainer } from "@/components/layout";
import { useGrantCall } from "@/lib/queries/grant-calls";
import { HtmlContentRenderer } from "@/components/research/proposal/steps/HtmlContentRenderer";
import { GrantImageWithFallback } from "@/components/features/research/grant-calls/GrantImageWithFallback";
import { GrantProposalTracksSection } from "@/components/features/research/grant-calls/GrantProposalTracksSection";
import {
  isGrantCallOpen,
  getGrantCallDeadlineInfo,
  formatBudget,
} from "@/components/features/research/grant-calls/GrantCallCard";
import { cn } from "@/lib/utils";

const statusConfig: Record<
  string,
  { label: string; className: string }
> = {
  draft: {
    label: "Draft",
    className: "bg-muted text-muted-foreground border-border",
  },
  published: {
    label: "Published",
    className: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800",
  },
  open: {
    label: "Open",
    className: "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800",
  },
  closed: {
    label: "Closed",
    className: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700",
  },
  archived: {
    label: "Archived",
    className: "bg-zinc-100 text-zinc-600 border-zinc-300 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-700",
  },
};

export default function ManageGrantDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const { data: call, isLoading, isError } = useGrantCall(id);

  const openStatus = useMemo(() => {
    if (!call) return { isOpen: false, deadline: null, daysRemaining: null, isClosingSoon: false };
    const isOpen = isGrantCallOpen(call);
    const deadlineInfo = getGrantCallDeadlineInfo(call);
    return {
      isOpen,
      ...deadlineInfo,
    };
  }, [call]);

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Grant management link copied to clipboard!");
    }
  };

  if (isLoading) {
    return (
      <PageContainer>
        <div className="space-y-6 w-full max-w-full">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-40 rounded-xl" />
          </div>
          <Skeleton className="h-56 sm:h-72 lg:h-80 w-full rounded-2xl sm:rounded-3xl" />
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-6 w-full">
            <div className="space-y-6">
              <Card className="rounded-2xl">
                <CardHeader>
                  <Skeleton className="h-6 w-48" />
                </CardHeader>
                <CardContent className="space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-4/6" />
                </CardContent>
              </Card>
            </div>
            <div className="space-y-6">
              <Card className="rounded-2xl">
                <CardHeader>
                  <Skeleton className="h-6 w-32" />
                </CardHeader>
                <CardContent className="space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </PageContainer>
    );
  }

  if (isError || !call) {
    return (
      <PageContainer>
        <div className="space-y-6 max-w-2xl mx-auto py-8">
          <Button variant="ghost" asChild className="rounded-xl">
            <Link href="/research/manage-grants">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Manage Grants
            </Link>
          </Button>
          <Card className="rounded-2xl border-dashed border-border/80 text-center p-8">
            <CardContent className="space-y-4 pt-4">
              <ShieldAlert className="h-12 w-12 text-destructive mx-auto opacity-80" />
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-foreground">
                  Grant Call Not Found
                </h2>
                <p className="text-sm text-muted-foreground">
                  The requested grant call does not exist or may have been removed.
                </p>
              </div>
              <Button asChild className="rounded-xl mt-2">
                <Link href="/research/manage-grants">Browse Managed Grants</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    );
  }

  const { isOpen, deadline, daysRemaining, isClosingSoon } = openStatus;
  const proposalTypes = call.proposalTypes ?? [];
  const installmentPlans = call.installmentPlans ?? [];
  const settings = call.settings;
  const budgetStr = formatBudget(call.budget);
  const openDate = call.openDate ? parseISO(call.openDate) : null;
  const closeDate = call.closeDate ? parseISO(call.closeDate) : null;

  const rawStatus = (call.status ?? "draft").toLowerCase();
  const statusInfo = statusConfig[rawStatus] ?? {
    label: call.status ?? "Unknown",
    className: "bg-muted text-muted-foreground border-border",
  };

  return (
    <PageContainer>
      <div className="space-y-6 w-full max-w-full">
        {/* Top Navigation & Header Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/research/manage-grants"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5 rounded-lg hover:bg-accent/40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Back to Manage Grants</span>
          </Link>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyLink}
              className="rounded-xl text-xs gap-1.5 h-9 font-medium"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Share Call</span>
            </Button>

            <Button
              size="sm"
              className="rounded-xl text-xs font-semibold gap-1.5 h-9 shadow-sm"
              asChild
            >
              <Link href={`/research/manage-grants/${call.id}/edit`}>
                <Edit className="h-3.5 w-3.5" />
                Edit Call Details
              </Link>
            </Button>
          </div>
        </div>

        {/* Hero Banner Section */}
        <div className="relative w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-border/70 bg-card shadow-sm contain-paint">
          {/* Banner Image with Fallback */}
          <div className="relative h-52 sm:h-64 md:h-72 lg:h-80 w-full overflow-hidden bg-muted">
            <GrantImageWithFallback
              src={call.bannerImage || call.thumbnailImage}
              alt={call.title}
              fallbackSrc="/grant-banner.png"
              sizes="100vw"
              priority
            />
            {/* Subtle gradient overlay for image depth */}
            <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/40 to-transparent pointer-events-none" />

            {/* Floating Badges */}
            <div className="absolute top-4 left-4 sm:top-6 sm:left-6 flex flex-wrap items-center gap-2 z-10">
              <Badge
                variant="outline"
                className={cn(
                  "font-bold text-xs px-3 py-1 shadow-sm border",
                  statusInfo.className,
                )}
              >
                {isOpen && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse inline-block" />
                )}
                {statusInfo.label}
              </Badge>

              {isOpen && isClosingSoon && daysRemaining !== null && (
                <Badge className="bg-amber-500 text-amber-950 font-bold border-amber-400 text-xs px-2.5 py-1 shadow-sm flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {daysRemaining === 0
                    ? "Closes Today!"
                    : `${daysRemaining} Days Left`}
                </Badge>
              )}

              {call.currentYear && (
                <Badge
                  variant="secondary"
                  className="bg-card/95 text-foreground text-xs font-semibold shadow-sm border border-border/60"
                >
                  <GraduationCap className="w-3.5 h-3.5 mr-1 text-primary inline-block" />
                  {call.currentYear}
                </Badge>
              )}
            </div>
          </div>

          {/* Title Bar */}
          <div className="p-6 sm:p-8 bg-card border-t border-border/60">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 flex-1 min-w-0">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground leading-tight">
                  {call.title}
                </h1>

                {/* Proposal Type Badges */}
                {proposalTypes.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-xs font-medium text-muted-foreground mr-1">
                      Tracks:
                    </span>
                    {proposalTypes.map((type) => (
                      <Badge
                        key={type.id}
                        variant="secondary"
                        className="bg-primary/5 text-primary border border-primary/20 text-xs font-medium px-2.5 py-0.5 rounded-lg"
                      >
                        <Layers className="w-3 h-3 mr-1 inline-block opacity-70" />
                        {type.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Direct Actions */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="lg"
                  className="rounded-xl text-xs font-semibold h-11"
                  asChild
                >
                  <Link href={`/research/grant-calls/${call.id}`} target="_blank">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Researcher View
                  </Link>
                </Button>

                <Button
                  size="lg"
                  className="rounded-xl font-bold px-6 h-11 shadow-sm gap-2"
                  onClick={() => {
                    router.push(`/research/manage-grants/${call.id}/edit`);
                  }}
                >
                  <Edit className="h-4 w-4" />
                  Edit Call
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Flexible 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start w-full">
          {/* Main Column */}
          <div className="space-y-6 min-w-0">
            {/* Overview & Objective */}
            <Card className="rounded-2xl border-border/70 shadow-sm overflow-hidden bg-card">
              <CardHeader className="pb-4 border-b border-border/40">
                <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Call Overview & Objective
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5 leading-relaxed text-sm text-muted-foreground space-y-4">
                <HtmlContentRenderer
                  content={
                    call.description ||
                    call.shortDescription ||
                    "No description provided for this grant call."
                  }
                  showFullContent
                />
              </CardContent>
            </Card>

            {/* Eligibility Criteria */}
            <Card className="rounded-2xl border-border/70 shadow-sm overflow-hidden bg-card">
              <CardHeader className="pb-4 border-b border-border/40">
                <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  Eligibility Criteria
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5 space-y-4">
                <div className="rounded-xl border border-primary/15 bg-primary/5 p-4 text-xs sm:text-sm text-foreground/90 leading-relaxed">
                  <HtmlContentRenderer
                    content={
                      call.eligibilityCriteria ||
                      "General eligibility requirements apply."
                    }
                    showFullContent
                  />
                </div>
              </CardContent>
            </Card>

            {/* Supported Proposal Tracks (Scalable Section) */}
            <GrantProposalTracksSection
              proposalTypes={proposalTypes}
            />

            {/* Installment Plan Structure */}
            {installmentPlans.length > 0 && (
              <Card className="rounded-2xl border-border/70 shadow-sm overflow-hidden bg-card">
                <CardHeader className="pb-4 border-b border-border/40">
                  <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
                    <Banknote className="h-5 w-5 text-emerald-600" />
                    Installment & Milestone Disbursement Plans
                  </CardTitle>
                  <CardDescription>
                    Configured payment percentages linked to progress milestones
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-5">
                  <div className="space-y-3">
                    {installmentPlans.map((plan, idx) => (
                      <div
                        key={plan.id || idx}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl border border-border/60 bg-muted/15"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-emerald-500/10 text-emerald-600 font-bold text-xs flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {plan.installmentNumber
                                ? `Installment #${plan.installmentNumber}`
                                : `Stage ${idx + 1}`}
                            </p>
                            {plan.milestoneName && (
                              <p className="text-xs text-muted-foreground">
                                {plan.milestoneName}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-left sm:text-right">
                          <Badge variant="outline" className="font-semibold text-xs">
                            {plan.percentage}% Allocation
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sticky Sidebar: Dates, Governance Settings, Quick Actions */}
          <div className="space-y-6 xl:sticky xl:top-6">
            {/* Key Timeline Card */}
            <Card className="rounded-2xl border-border/70 shadow-sm bg-card overflow-hidden">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  Key Dates & Timeline
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div className="space-y-3.5 text-xs">
                  {/* Open Date */}
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0 mt-0.5">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-muted-foreground font-medium block">
                        Open Date
                      </span>
                      <span className="text-sm font-bold text-foreground mt-0.5 block">
                        {openDate
                          ? format(openDate, "MMMM d, yyyy")
                          : "Not specified"}
                      </span>
                    </div>
                  </div>

                  {/* Close Date */}
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-600 shrink-0 mt-0.5">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-muted-foreground font-medium block">
                        Close Date
                      </span>
                      <span className="text-sm font-bold text-foreground mt-0.5 block">
                        {closeDate
                          ? format(closeDate, "MMMM d, yyyy")
                          : "Deadline not set"}
                      </span>
                    </div>
                  </div>

                  {/* Budget */}
                  {budgetStr && (
                    <div className="flex items-start gap-3 pt-2 border-t border-border/50">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 shrink-0 mt-0.5">
                        <Banknote className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-muted-foreground font-medium block">
                          Allocated Budget
                        </span>
                        <span className="text-sm font-bold text-foreground mt-0.5 block">
                          {budgetStr}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Governance & Submission Settings (if available) */}
            {settings && (
              <Card className="rounded-2xl border-border/70 shadow-sm bg-card overflow-hidden">
                <CardHeader className="pb-3 border-b border-border/40">
                  <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                    <Settings className="h-4 w-4 text-primary" />
                    Review & Submission Governance
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between py-1 border-b border-border/40">
                    <span className="text-muted-foreground">Peer Review Required:</span>
                    <Badge variant={settings.requirePeerReview ? "default" : "secondary"} className="text-[10px]">
                      {settings.requirePeerReview ? "Yes" : "No"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-border/40">
                    <span className="text-muted-foreground">Committee Review:</span>
                    <Badge variant={settings.requireCommitteeReview ? "default" : "secondary"} className="text-[10px]">
                      {settings.requireCommitteeReview ? "Yes" : "No"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="text-muted-foreground">First-Level Screening:</span>
                    <Badge variant={settings.firstLevelScreeningResultCheck ? "default" : "secondary"} className="text-[10px]">
                      {settings.firstLevelScreeningResultCheck ? "Enforced" : "Optional"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Administrative Actions Card */}
            <Card className="rounded-2xl border-primary/30 bg-primary/[0.02] shadow-sm overflow-hidden">
              <CardContent className="p-5 space-y-3">
                <h3 className="text-sm font-bold text-foreground">
                  Grant Actions
                </h3>
                <div className="space-y-2">
                  <Button
                    size="sm"
                    className="w-full rounded-xl font-semibold h-10 gap-2"
                    asChild
                  >
                    <Link href={`/research/manage-grants/${call.id}/edit`}>
                      <Edit className="h-4 w-4" />
                      Edit Call Parameters
                    </Link>
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full rounded-xl font-medium h-10 gap-2"
                    asChild
                  >
                    <Link href={`/research/grant-calls/${call.id}`} target="_blank">
                      <ExternalLink className="h-3.5 w-3.5" />
                      View Public Researcher Page
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
