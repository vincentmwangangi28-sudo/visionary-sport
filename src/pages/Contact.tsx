import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Mail,
  Clock,
  Send,
  CheckCircle2,
  Shield,
  MessageSquare,
  Globe,
  HelpCircle,
} from 'lucide-react';
import { toast } from 'sonner';

export default function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error('Please fill in all required fields.');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
      toast.success('Inquiry prepared for PredictPro Editorial Desk.');
    }, 300);
  };

  const mailtoFallbackHref = `mailto:editorial@predictpro.guru?subject=${encodeURIComponent(
    subject.trim() || 'PredictPro Intelligence Inquiry'
  )}&body=${encodeURIComponent(
    `From: ${name.trim()} (${email.trim()})\n\n${message.trim()}`
  )}`;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title="Contact PredictPro Editorial Desk | PredictPro Intelligence"
        description="Contact PredictPro Intelligence editorial and engineering desks for football analytics inquiries, data corrections, privacy requests, and feedback."
        canonical="/contact"
      />
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-10 pb-20 max-w-5xl space-y-8" id="main-content">
        <Breadcrumbs currentTitle="Contact Us" />

        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <p className="text-xs font-semibold text-primary">
            Editorial &amp; Technical Support Desk
          </p>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight">Get in Touch</h1>
          <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
            Questions about Expected Goals (xG) methodology, live telemetry coverage, data corrections, or privacy rights? Reach the PredictPro team below.
          </p>
        </div>

        <div className="grid md:grid-cols-5 gap-8 items-start">
          <div className="md:col-span-2 space-y-4">
            <Card className="border-border/70 bg-card">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Globe className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Publisher Information</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  Official publication &amp; editorial contact details
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-0 text-xs space-y-3 text-muted-foreground">
                <div>
                  <strong className="text-foreground block mb-0.5">Platform Name</strong>
                  <span>PredictPro Intelligence</span>
                </div>
                <div>
                  <strong className="text-foreground block mb-0.5">Editorial &amp; Privacy Email</strong>
                  <a
                    href="mailto:editorial@predictpro.guru"
                    className="text-primary hover:underline font-mono"
                  >
                    editorial@predictpro.guru
                  </a>
                </div>
                <div>
                  <strong className="text-foreground block mb-0.5">Official Website</strong>
                  <a
                    href="https://www.predictpro.guru/"
                    className="text-primary hover:underline font-mono"
                  >
                    https://www.predictpro.guru
                  </a>
                </div>
                <div>
                  <strong className="text-foreground block mb-0.5">Advertising Partners</strong>
                  <span className="font-mono text-foreground">Adsterra (Site 6285777) · Monetag (Zone 12512790)</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 bg-card">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Mail className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Response Desks</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 pt-0 text-xs space-y-3">
                <div className="flex items-start gap-2.5">
                  <MessageSquare className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <strong className="text-foreground block">Editorial &amp; Corrections</strong>
                    <a
                      href="mailto:editorial@predictpro.guru"
                      className="text-primary hover:underline font-mono"
                    >
                      editorial@predictpro.guru
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Shield className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <strong className="text-foreground block">Privacy &amp; Data Requests</strong>
                    <a
                      href="mailto:editorial@predictpro.guru"
                      className="text-primary hover:underline font-mono"
                    >
                      editorial@predictpro.guru
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <strong className="text-foreground block">Typical Response Window</strong>
                    <span className="text-muted-foreground">Within 24 to 48 business hours</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="p-4 rounded-xl border border-border/80 bg-muted/20 text-xs text-muted-foreground space-y-2">
              <div className="font-semibold text-foreground flex items-center gap-1.5">
                <HelpCircle className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Self-Service Documentation</span>
              </div>
              <p>
                Review our{' '}
                <Link to="/methodology" className="text-primary hover:underline font-medium">
                  Statistical Methodology
                </Link>
                ,{' '}
                <Link to="/editorial-policy" className="text-primary hover:underline font-medium">
                  Editorial Policy
                </Link>
                , or{' '}
                <Link to="/educational-disclaimer" className="text-primary hover:underline font-medium">
                  Educational Disclaimer
                </Link>
                .
              </p>
            </div>
          </div>

          <div className="md:col-span-3">
            <Card className="border-border">
              <CardHeader className="p-6 pb-4">
                <CardTitle className="text-xl font-bold">Send an Inquiry</CardTitle>
                <CardDescription className="text-xs">
                  Prepare your inquiry below or dispatch directly to editorial@predictpro.guru.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 pt-0">
                {submitted ? (
                  <div className="text-center py-8 space-y-4">
                    <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                    </div>
                    <div className="space-y-1.5">
                      <h2 className="text-xl font-bold">Inquiry Ready to Dispatch</h2>
                      <p className="text-sm text-muted-foreground max-w-md mx-auto">
                        Thank you, {name}. Click below to send your formatted inquiry directly via your email client to{' '}
                        <strong className="text-foreground">editorial@predictpro.guru</strong>.
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-3">
                      <a
                        href={mailtoFallbackHref}
                        className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
                      >
                        <Mail className="h-4 w-4" aria-hidden="true" />
                        <span>Open in Email Client</span>
                      </a>
                      <Button
                        variant="outline"
                        className="min-h-[44px]"
                        onClick={() => {
                          setSubmitted(false);
                          setName('');
                          setEmail('');
                          setSubject('');
                          setMessage('');
                        }}
                      >
                        Reset Form
                      </Button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground" htmlFor="contact-name">
                          Your Name <span className="text-rose-500">*</span>
                        </label>
                        <Input
                          id="contact-name"
                          type="text"
                          required
                          placeholder="e.g. Alex Morgan"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="min-h-[44px]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground" htmlFor="contact-email">
                          Your Email Address <span className="text-rose-500">*</span>
                        </label>
                        <Input
                          id="contact-email"
                          type="email"
                          required
                          placeholder="e.g. alex@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="min-h-[44px]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground" htmlFor="contact-subject">
                        Subject / Topic
                      </label>
                      <Input
                        id="contact-subject"
                        type="text"
                        placeholder="e.g. Data correction or Expected Goals methodology question"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="min-h-[44px]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground" htmlFor="contact-message">
                        Message Content <span className="text-rose-500">*</span>
                      </label>
                      <Textarea
                        id="contact-message"
                        required
                        rows={6}
                        placeholder="Share details of your football analytics question or data correction..."
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full sm:w-auto gap-2 min-h-[44px]"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      {isSubmitting ? 'Preparing Inquiry...' : 'Prepare Message'}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
