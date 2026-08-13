"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building,
  Clock,
  FileUp,
  Globe,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { createContactUsMessage } from "@/api/services/contact-us.service";
import { usePublicSettings, getSettingValue } from "@/lib/queries/settings";

export default function ContactPage() {
  const { data: settingsData } = usePublicSettings();
  const settings = settingsData?.settings;

  const contactEmail = getSettingValue(settings, "contact_email", "info@moh.gov.et");
  const contactPhone = getSettingValue(settings, "contact_phone", "+251 11 551 7000");
  const contactAddress = getSettingValue(settings, "contact_address", "Sudan Street, P.O. Box 1234, Addis Ababa, Ethiopia");
  const workingHours = getSettingValue(settings, "working_hours", "Monday - Friday: 8:30 AM - 5:30 PM (EAT)");
  const supportEmail = getSettingValue(settings, "support_email", "support@moh.gov.et");
  const facebookUrl = getSettingValue(settings, "facebook_url", "");
  const twitterUrl = getSettingValue(settings, "twitter_url", "");
  const linkedinUrl = getSettingValue(settings, "linkedin_url", "");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = (email: string) => {
    void navigator.clipboard.writeText(email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    const form = event.currentTarget;
    const formData = new FormData(form);

    const attachment = formData.get("attachment");
    const payload = {
      name: String(formData.get("name") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      subject: String(formData.get("subject") ?? "").trim(),
      message: String(formData.get("message") ?? "").trim(),
      attachment:
        attachment instanceof File && attachment.size > 0 ? attachment : null,
    };

    try {
      await createContactUsMessage(payload);
      setSuccessMessage(
        "Thank you! Your message has been received. Our team will get back to you shortly.",
      );
      form.reset();
      setAttachmentName(null);
    } catch (error) {
      const message =
        error && typeof error === "object" && "message" in error
          ? String((error as { message?: unknown }).message ?? "")
          : "";
      setErrorMessage(message || "Could not submit message. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background text-foreground py-8 sm:py-12">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl w-full space-y-8 sm:space-y-10">

        {/* ── HEADER SECTION ── */}
        <div className="space-y-2 max-w-3xl">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-foreground">
            Contact Us
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground font-medium leading-relaxed">
            Have questions regarding policy documents, research grants, or system access? Reach out to our team or send us a message directly.
          </p>
        </div>

        {/* ── 2-COLUMN MAIN CONTENT GRID ── */}
        <div className="grid gap-8 lg:grid-cols-12 items-start">

          {/* ── LEFT COLUMN (5 cols): Dynamic Office Channels ── */}
          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-3">
              <h2 className="text-xs font-black uppercase tracking-wider text-muted-foreground px-1">
                Official Channels
              </h2>

              {/* Email Card */}
              <Card className="border border-border/70 bg-card/70 backdrop-blur rounded-3xl p-5 shadow-xs hover:border-primary/30 transition-all">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Mail className="h-5.5 w-5.5" />
                  </div>
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Email Address
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleCopyEmail(contactEmail)}
                        className="text-[10px] font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        {copiedEmail ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                        {copiedEmail ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <a
                      href={`mailto:${contactEmail}`}
                      className="text-sm font-semibold text-foreground hover:text-primary transition-colors block truncate"
                    >
                      {contactEmail}
                    </a>
                    {supportEmail && supportEmail !== contactEmail && (
                      <p className="text-xs text-muted-foreground font-medium truncate pt-0.5">
                        Support: <a href={`mailto:${supportEmail}`} className="hover:underline text-foreground">{supportEmail}</a>
                      </p>
                    )}
                  </div>
                </div>
              </Card>

              {/* Phone Card */}
              <Card className="border border-border/70 bg-card/70 backdrop-blur rounded-3xl p-5 shadow-xs hover:border-primary/30 transition-all">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                    <Phone className="h-5.5 w-5.5" />
                  </div>
                  <div className="space-y-1 min-w-0 flex-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Phone Number
                    </h3>
                    <a
                      href={`tel:${contactPhone}`}
                      className="text-sm font-semibold text-foreground hover:text-primary transition-colors block truncate"
                    >
                      {contactPhone}
                    </a>
                  </div>
                </div>
              </Card>

              {/* Physical Address Card */}
              <Card className="border border-border/70 bg-card/70 backdrop-blur rounded-3xl p-5 shadow-xs hover:border-primary/30 transition-all">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                    <MapPin className="h-5.5 w-5.5" />
                  </div>
                  <div className="space-y-1 min-w-0 flex-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Headquarters Address
                    </h3>
                    <p className="text-sm font-semibold text-foreground leading-snug">
                      {contactAddress}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Office Hours Card */}
              <Card className="border border-border/70 bg-card/70 backdrop-blur rounded-3xl p-5 shadow-xs hover:border-primary/30 transition-all">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Clock className="h-5.5 w-5.5" />
                  </div>
                  <div className="space-y-1 min-w-0 flex-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Office Working Hours
                    </h3>
                    <p className="text-sm font-semibold text-foreground leading-snug">
                      {workingHours}
                    </p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Social Media Links (if configured) */}
            {(facebookUrl || twitterUrl || linkedinUrl) && (
              <div className="pt-2 space-y-2">
                <h2 className="text-xs font-black uppercase tracking-wider text-muted-foreground px-1">
                  Connect With Us
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  {facebookUrl && (
                    <Button asChild variant="outline" size="sm" className="rounded-xl text-xs font-bold gap-1.5 border-border/70">
                      <a href={facebookUrl} target="_blank" rel="noopener noreferrer">
                        <Globe className="h-3.5 w-3.5 text-blue-600" /> Facebook
                      </a>
                    </Button>
                  )}
                  {twitterUrl && (
                    <Button asChild variant="outline" size="sm" className="rounded-xl text-xs font-bold gap-1.5 border-border/70">
                      <a href={twitterUrl} target="_blank" rel="noopener noreferrer">
                        <Globe className="h-3.5 w-3.5 text-sky-500" /> Twitter / X
                      </a>
                    </Button>
                  )}
                  {linkedinUrl && (
                    <Button asChild variant="outline" size="sm" className="rounded-xl text-xs font-bold gap-1.5 border-border/70">
                      <a href={linkedinUrl} target="_blank" rel="noopener noreferrer">
                        <Globe className="h-3.5 w-3.5 text-blue-700" /> LinkedIn
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ── RIGHT COLUMN (7 cols): Sleek Form ── */}
          <div className="lg:col-span-7">
            <Card className="border border-border/70 bg-card/80 backdrop-blur rounded-3xl shadow-xl overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-primary via-cyan-500 to-indigo-500" />
              
              <CardContent className="p-6 sm:p-8">
                <form className="space-y-5" onSubmit={handleSubmit}>
                  
                  {/* Name & Email Row */}
                  <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Full Name <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="name"
                        name="name"
                        placeholder="Your full name"
                        className="h-11 rounded-2xl bg-background border-border/70 text-sm font-medium focus-visible:ring-primary/30"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Email Address <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="name@example.com"
                        className="h-11 rounded-2xl bg-background border-border/70 text-sm font-medium focus-visible:ring-primary/30"
                        required
                      />
                    </div>
                  </div>

                  {/* Phone & Subject Row */}
                  <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Phone Number <span className="text-muted-foreground text-[10px] font-normal">(Optional)</span>
                      </Label>
                      <Input
                        id="phone"
                        name="phone"
                        placeholder="+251..."
                        className="h-11 rounded-2xl bg-background border-border/70 text-sm font-medium focus-visible:ring-primary/30"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="subject" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Subject <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="subject"
                        name="subject"
                        placeholder="e.g. Policy Query, Technical Issue"
                        className="h-11 rounded-2xl bg-background border-border/70 text-sm font-medium focus-visible:ring-primary/30"
                        required
                      />
                    </div>
                  </div>

                  {/* Message Field */}
                  <div className="space-y-2">
                    <Label htmlFor="message" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Your Message <span className="text-red-500">*</span>
                    </Label>
                    <Textarea
                      id="message"
                      name="message"
                      placeholder="Write your message or detailed inquiry here..."
                      rows={5}
                      className="rounded-2xl bg-background border-border/70 text-sm font-medium focus-visible:ring-primary/30 resize-none p-4"
                      required
                    />
                  </div>

                  {/* Attachment Pill */}
                  <div className="space-y-2">
                    <Label htmlFor="attachment" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      File Attachment <span className="text-muted-foreground text-[10px] font-normal">(Optional)</span>
                    </Label>
                    <input
                      ref={fileInputRef}
                      id="attachment"
                      name="attachment"
                      type="file"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0] ?? null;
                        setAttachmentName(file?.name ?? null);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-border/80 bg-muted/20 px-4 py-3.5 text-left transition-colors hover:border-primary/40 hover:bg-primary/5 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 text-sm font-medium text-muted-foreground min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-background text-primary shadow-xs border border-border/60">
                          <FileUp className="h-4 w-4" />
                        </div>
                        <div className="truncate">
                          <p className="text-xs font-bold text-foreground truncate">
                            {attachmentName ?? "Attach a file"}
                          </p>
                          <p className="text-[10px] text-muted-foreground font-medium">
                            PDF, Word document, or image (max 10MB)
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider rounded-lg shrink-0">
                        {attachmentName ? "Change" : "Browse"}
                      </Badge>
                    </button>
                  </div>

                  {/* Feedback Banners */}
                  {errorMessage && (
                    <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-xs font-semibold text-red-600 dark:text-red-400 flex items-center gap-2.5">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {successMessage && (
                    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      <span>{successMessage}</span>
                    </div>
                  )}

                  {/* Action Button */}
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full h-12 rounded-2xl font-bold gap-2 text-sm shadow-md hover:shadow-lg transition-all"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      "Submitting Message..."
                    ) : (
                      <>
                        Send Message
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>

                </form>
              </CardContent>
            </Card>
          </div>

        </div>

      </div>
    </div>
  );
}