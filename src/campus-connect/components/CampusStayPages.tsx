import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  MapPin,
  Building2,
  GraduationCap,
  CheckCircle2,
  ArrowRight,
  Mail,
  Phone,
  Lock,
  Send,
  Droplets,
  Clock,
  MessageCircle,
  Loader2,
  AlertCircle,
  ExternalLink,
  FileCheck2
} from 'lucide-react';
import { campusStayApi } from '../api/client.ts';

interface PageActionProps {
  onNavigateExplore: () => void;
  onNavigateLandlord?: () => void;
  onNavigateContact?: () => void;
  onOpenCompliance?: () => void;
}

export const AboutView: React.FC<PageActionProps> = ({
  onNavigateExplore,
  onNavigateContact,
  onOpenCompliance
}) => {
  return (
    <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-24 pb-14 space-y-8 text-[#F4EFE6]">
      {/* Primary Story Card — high transparency so ambient architectural background shines through */}
      <div className="bg-[#F4EFE6]/[0.014] backdrop-blur-md border border-[#F4EFE6]/[0.07] rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-[0_24px_60px_rgba(0,0,0,0.22)]">
        <div className="lg:col-span-5 relative aspect-[4/3] lg:aspect-auto bg-[#1A1C18]/20">
          <img
            src="/src/assets/images/uni_strathmore_madaraka_1793557834954.jpg"
            alt="Kenyan university campus buildings and walkway"
            loading="lazy"
            className="w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A1C18]/65 via-transparent to-transparent" />
        </div>

        <div className="lg:col-span-7 p-6 sm:p-10 space-y-6">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.18em] font-semibold text-[#C9894B]">
              Who We Are
            </span>
            <h1 className="text-3xl sm:text-4xl font-semibold font-display text-[#F4EFE6] mt-2">
              About CampusStay
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#EAE3D5]/90 leading-relaxed">
              CampusStay brings transparent, verified student housing discovery to Kenyan higher education across all 47 counties. Our mission is simple: connect university and college students directly with KYC-verified landlords near campus gates—with honest monthly KES rates, live room availability, and zero broker fees.
            </p>
            <p className="mt-3 text-xs sm:text-sm text-[#B8B1A5] leading-relaxed">
              Finding safe accommodation around Madaraka, Juja, Kikuyu, Njoro, or Mombasa shouldn&apos;t mean paying unverified agents or walking blind into misleading rooms. Every residence on CampusStay carries real photos, transparent deposit expectations, and direct landlord contact.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4 border-t border-[#F4EFE6]/[0.07]">
            <div className="p-4 rounded-2xl bg-[#1A1C18]/22 backdrop-blur-sm border border-[#F4EFE6]/[0.06] space-y-2">
              <ShieldCheck className="w-5 h-5 text-[#4ADE80]" />
              <h2 className="text-sm font-bold text-[#F4EFE6]">Verified Landlords</h2>
              <p className="text-xs text-[#B8B1A5] leading-relaxed">
                Property owners complete KYC identity and ownership vetting before receiving a trust badge.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#1A1C18]/22 backdrop-blur-sm border border-[#F4EFE6]/[0.06] space-y-2">
              <MapPin className="w-5 h-5 text-[#C9894B]" />
              <h2 className="text-sm font-bold text-[#F4EFE6]">Campus Proximity</h2>
              <p className="text-xs text-[#B8B1A5] leading-relaxed">
                Real distance estimates across Strathmore, UoN, JKUAT, KU, TUM, Maseno, Moi, Egerton, and 47 counties.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#1A1C18]/22 backdrop-blur-sm border border-[#F4EFE6]/[0.06] space-y-2">
              <Lock className="w-5 h-5 text-[#F4EFE6]" />
              <h2 className="text-sm font-bold text-[#F4EFE6]">KDPA 2019 Protected</h2>
              <p className="text-xs text-[#B8B1A5] leading-relaxed">
                Statutory Kenya Data Protection Act 2019 data export and Right to Erasure controls on every account.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onNavigateExplore}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#F4EFE6] hover:bg-[#C9894B] text-[#1A1C18] font-bold text-xs cursor-pointer transition-colors"
            >
              <span>Browse Verified Listings</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {onOpenCompliance && (
              <button
                type="button"
                onClick={onOpenCompliance}
                className="px-5 py-2.5 rounded-2xl bg-[#F4EFE6]/[0.06] hover:bg-[#F4EFE6]/[0.14] border border-[#F4EFE6]/[0.08] text-[#F4EFE6] text-xs font-semibold cursor-pointer transition-colors"
              >
                Read Privacy & KDPA 2019 Policy
              </button>
            )}
          </div>
        </div>
      </div>

      {/* How CampusStay Works */}
      <div className="bg-[#F4EFE6]/[0.012] backdrop-blur-md border border-[#F4EFE6]/[0.06] rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.18em] font-semibold text-[#C9894B]">
              Student Discovery Process
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold font-display text-[#F4EFE6] mt-1">
              How CampusStay Works
            </h2>
          </div>
          <p className="text-xs text-[#B8B1A5] max-w-md">
            Built to eliminate viewing scams, stale hostel notices, and hidden agent commissions across Kenyan university towns.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              step: '01',
              title: 'Search by Campus & County',
              body: 'Filter verified bedsitters, single rooms, hostels, and studio apartments by county, nearest university gate, monthly KES rent, and essential amenities.'
            },
            {
              step: '02',
              title: 'Inspect Verified Amenities',
              body: 'Check 24/7 water supply, gated security, study Wi-Fi, deposit rules, walking minutes to lecture halls, and 30-day landlord vacancy confirmation.'
            },
            {
              step: '03',
              title: 'Meet Landlords Directly',
              body: 'Send viewing inquiries straight to verified property owners or caretakers without middlemen, broker fees, or guesswork before semester opening.'
            }
          ].map((item) => (
            <div
              key={item.step}
              className="p-5 rounded-2xl bg-[#1A1C18]/20 backdrop-blur-sm border border-[#F4EFE6]/[0.06] space-y-2.5"
            >
              <span className="text-xs font-mono tracking-[0.2em] text-[#C9894B] font-semibold">
                STEP {item.step}
              </span>
              <h3 className="text-base font-bold text-[#F4EFE6]">{item.title}</h3>
              <p className="text-xs sm:text-sm text-[#B8B1A5] leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Verification & Living Standards */}
      <div className="bg-[#F4EFE6]/[0.012] backdrop-blur-md border border-[#F4EFE6]/[0.06] rounded-3xl p-6 sm:p-8 space-y-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-[0.18em] font-semibold text-[#C9894B]">
            Trust & Safety Charter
          </span>
          <h2 className="text-2xl sm:text-3xl font-semibold font-display text-[#F4EFE6] mt-1">
            Verification & Student Living Standards
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#1A1C18]/20 backdrop-blur-sm border border-[#F4EFE6]/[0.06] space-y-2.5">
            <FileCheck2 className="w-5 h-5 text-[#4ADE80]" />
            <h3 className="text-sm font-bold text-[#F4EFE6]">KYC & Title Vetting</h3>
            <p className="text-xs text-[#B8B1A5] leading-relaxed">
              Landlords submit national ID and ownership or caretaking authorization before earning Verified status.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#1A1C18]/20 backdrop-blur-sm border border-[#F4EFE6]/[0.06] space-y-2.5">
            <Clock className="w-5 h-5 text-[#C9894B]" />
            <h3 className="text-sm font-bold text-[#F4EFE6]">30-Day Vacancy Checks</h3>
            <p className="text-xs text-[#B8B1A5] leading-relaxed">
              Properties confirm room availability on a 30-day cadence so students only inquire on genuinely open stays.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#1A1C18]/20 backdrop-blur-sm border border-[#F4EFE6]/[0.06] space-y-2.5">
            <Droplets className="w-5 h-5 text-[#7DD3FC]" />
            <h3 className="text-sm font-bold text-[#F4EFE6]">Water & Security Clarity</h3>
            <p className="text-xs text-[#B8B1A5] leading-relaxed">
              Every listing clearly declares borehole/council water reliability, perimeter CCTV, guards, and fiber Wi-Fi.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#1A1C18]/20 backdrop-blur-sm border border-[#F4EFE6]/[0.06] space-y-2.5">
            <Building2 className="w-5 h-5 text-[#F4EFE6]" />
            <h3 className="text-sm font-bold text-[#F4EFE6]">47-County Coverage</h3>
            <p className="text-xs text-[#B8B1A5] leading-relaxed">
              Mapped around Kenya&apos;s public and private university campuses across all 47 counties with transparent KES rates.
            </p>
          </div>
        </div>
      </div>

      {/* Direct Verification & Student Support Desk */}
      <div className="bg-[#F4EFE6]/[0.012] backdrop-blur-md border border-[#F4EFE6]/[0.06] rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <span className="text-xs font-mono uppercase tracking-[0.18em] font-semibold text-[#C9894B]">
            Direct Verification &amp; Support Desk
          </span>
          <h2 className="text-xl sm:text-2xl font-semibold font-display text-[#F4EFE6]">
            Questions, Landlord KYC, or Listing Reports?
          </h2>
          <p className="text-xs sm:text-sm text-[#B8B1A5] leading-relaxed">
            Reach our verification team directly by email, phone, or WhatsApp—every message logs straight to our desk and triggers instant notifications.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-mono text-[#F4EFE6]">
            <a
              href="mailto:jacksonkipchumba001@gmail.com?subject=CampusStay%20Verification%20Support"
              className="inline-flex items-center gap-1.5 text-[#C9894B] hover:underline"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>jacksonkipchumba001@gmail.com</span>
            </a>
            <a
              href="tel:+254706181466"
              className="inline-flex items-center gap-1.5 hover:text-[#C9894B] transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-[#C9894B]" />
              <span>+254706181466</span>
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href="https://wa.me/254706181466?text=Hello%20CampusStay%20Verification%20Desk%2C%20I%20would%20like%20assistance."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#4ADE80]/15 hover:bg-[#4ADE80]/25 border border-[#4ADE80]/30 text-xs font-bold text-[#F4EFE6] transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-[#4ADE80]" />
            <span>WhatsApp Desk</span>
          </a>
          {onNavigateContact && (
            <button
              type="button"
              onClick={onNavigateContact}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#F4EFE6] hover:bg-[#C9894B] text-[#1A1C18] font-bold text-xs cursor-pointer transition-colors"
            >
              <span>Open Contact Form</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

export const FeaturesView: React.FC<PageActionProps> = ({
  onNavigateExplore,
  onNavigateLandlord,
  onNavigateContact
}) => {
  return (
    <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-24 pb-12 space-y-8 text-[#F4EFE6]">
      <div className="space-y-2">
        <span className="text-xs font-mono uppercase tracking-[0.18em] font-semibold text-[#C9894B]">
          Platform Capabilities
        </span>
        <h1 className="text-3xl sm:text-4xl font-semibold font-display text-[#F4EFE6]">
          Built for Students &amp; Verified Landlords
        </h1>
        <p className="text-sm text-[#B8B1A5] max-w-2xl">
          Focused workflows for finding safe rooms near campus and keeping student residence vacancies updated in real time.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="bg-[#F4EFE6]/[0.014] backdrop-blur-md border border-[#F4EFE6]/[0.07] rounded-3xl overflow-hidden flex flex-col justify-between shadow-[0_24px_60px_rgba(0,0,0,0.22)]">
          <div className="aspect-[16/9] w-full overflow-hidden bg-[#1A1C18]/25">
            <img
              src="/src/assets/images/property_cozy_bedsitter_balcony_1793554950346.jpg"
              alt="Bright student bedsitter interior"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-8 space-y-6 flex-1 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-10 h-10 rounded-2xl bg-[#1A1C18]/30 border border-[#F4EFE6]/[0.06] flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-[#C9894B]" />
              </div>
              <h2 className="text-xl font-bold text-[#F4EFE6]">For Students</h2>
              <p className="text-sm text-[#B8B1A5]">
                Browse verified accommodation in Cinematic 3D viewing, compare monthly rent in KES, review campus proximity on maps, and submit viewing inquiries directly without creating an account.
              </p>
              <ul className="space-y-2.5 text-xs text-[#B8B1A5]">
                {[
                  'Filter by county, university, surrounding accommodation area, room type, and KES budget',
                  'Cinematic 3D card explorer alongside grid, Google Maps walking radius, and university directory views',
                  'Save shortlisted stays and submit direct viewing applications straight to landlords',
                  'Read verified resident reviews and flag inaccurate pricing or stale vacancies'
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={onNavigateExplore}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#F4EFE6] hover:bg-[#C9894B] text-[#1A1C18] font-bold text-xs cursor-pointer transition-colors self-start"
            >
              <span>Explore Stays</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </article>

        <article className="bg-[#F4EFE6]/[0.014] backdrop-blur-md border border-[#F4EFE6]/[0.07] rounded-3xl overflow-hidden flex flex-col justify-between shadow-[0_24px_60px_rgba(0,0,0,0.22)]">
          <div className="aspect-[16/9] w-full overflow-hidden bg-[#1A1C18]/25">
            <img
              src="/src/assets/images/property_modern_studio_apartment_1793554949043.jpg"
              alt="Modern student studio apartment property"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-8 space-y-6 flex-1 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-10 h-10 rounded-2xl bg-[#1A1C18]/30 border border-[#F4EFE6]/[0.06] flex items-center justify-center">
                <Building2 className="w-5 h-5 text-[#F4EFE6]" />
              </div>
              <h2 className="text-xl font-bold text-[#F4EFE6]">For Landlords</h2>
              <p className="text-sm text-[#B8B1A5]">
                Register a landlord portal account to publish verified listings, confirm 30-day room vacancy freshness, respond to student viewing requests, and earn KYC verification.
              </p>
              <ul className="space-y-2.5 text-xs text-[#B8B1A5]">
                {[
                  'Create and manage bedsitter, studio, hostel, and apartment units',
                  'One-click 30-day vacancy confirmation to keep listings active',
                  'Accept or decline student viewing inquiries directly',
                  'Submit title deed / ID proof for Verified Landlord standing'
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {onNavigateLandlord && (
              <button
                type="button"
                onClick={onNavigateLandlord}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#F4EFE6]/[0.07] hover:bg-[#F4EFE6] hover:text-[#1A1C18] border border-[#F4EFE6]/[0.08] text-[#F4EFE6] font-bold text-xs cursor-pointer transition-colors self-start"
              >
                <span>Open Landlord Portal</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </article>
      </div>

      {/* Live Desk Notifications & Direct Assistance */}
      <div className="bg-[#F4EFE6]/[0.012] backdrop-blur-md border border-[#F4EFE6]/[0.06] rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <span className="text-xs font-mono uppercase tracking-[0.18em] font-semibold text-[#C9894B]">
            Real-Time Notifications &amp; Trust Desk
          </span>
          <h2 className="text-xl sm:text-2xl font-semibold font-display text-[#F4EFE6]">
            Instant Desk Alerts for Every Enquiry &amp; KYC Submission
          </h2>
          <p className="text-xs sm:text-sm text-[#B8B1A5] leading-relaxed">
            Every viewing request, listing discrepancy report, and landlord KYC submission routes directly to{' '}
            <a href="mailto:jacksonkipchumba001@gmail.com" className="text-[#C9894B] hover:underline font-mono">
              jacksonkipchumba001@gmail.com
            </a>{' '}
            and{' '}
            <a href="tel:+254706181466" className="text-[#F4EFE6] hover:text-[#C9894B] font-mono">
              +254706181466
            </a>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href="https://wa.me/254706181466?text=Hello%20CampusStay%2C%20I%20need%20help%20with%20student%20housing%20or%20landlord%20verification."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#4ADE80]/15 hover:bg-[#4ADE80]/25 border border-[#4ADE80]/30 text-xs font-bold text-[#F4EFE6] transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-[#4ADE80]" />
            <span>WhatsApp +254706181466</span>
          </a>
          {onNavigateContact && (
            <button
              type="button"
              onClick={onNavigateContact}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#F4EFE6] hover:bg-[#C9894B] text-[#1A1C18] font-bold text-xs cursor-pointer transition-colors"
            >
              <span>Message Verification Desk</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

const DEFAULT_CONTACT_EMAIL = 'jacksonkipchumba001@gmail.com';
const DEFAULT_CONTACT_PHONE = '+254706181466';

interface SentReceipt {
  id: string;
  recipientEmail: string;
  recipientPhone: string;
  persisted: boolean;
  emailSent: boolean;
  emailProvider: string;
  messageId?: string;
  webhookSent: boolean;
  whatsappSent: boolean;
  note: string;
  createdAt: string;
  submittedName: string;
  submittedEmail: string;
  submittedTopic: string;
  submittedMessage: string;
}

interface NotificationLogItem {
  id: string;
  senderLabel: string;
  topic: string;
  recipientEmail: string;
  timestamp: string;
}

export const ContactView: React.FC<{ onOpenCompliance?: () => void }> = ({
  onOpenCompliance
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('Student housing enquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentReceipt, setSentReceipt] = useState<SentReceipt | null>(null);
  const [notifications, setNotifications] = useState<NotificationLogItem[]>([]);
  const [recipientEmail, setRecipientEmail] = useState(DEFAULT_CONTACT_EMAIL);
  const [recipientPhone, setRecipientPhone] = useState(DEFAULT_CONTACT_PHONE);

  const loadNotifications = async () => {
    try {
      const [rows, desk] = await Promise.all([
        campusStayApi.getContactNotifications(),
        campusStayApi.getContactDeskInfo().catch(() => null)
      ]);
      setNotifications(rows);
      if (desk?.recipientEmail) setRecipientEmail(desk.recipientEmail);
      if (desk?.recipientPhone) setRecipientPhone(desk.recipientPhone);
    } catch {
      // keep existing notifications if offline/unavailable
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    const submittedName = name.trim();
    const submittedEmail = email.trim();
    const submittedPhone = phone.trim() || undefined;
    const submittedTopic = topic;
    const submittedMessage = message.trim();

    try {
      const result = await campusStayApi.submitContactMessage({
        name: submittedName,
        email: submittedEmail,
        phone: submittedPhone,
        topic: submittedTopic,
        message: submittedMessage
      });

      setSentReceipt({
        ...result,
        submittedName,
        submittedEmail,
        submittedTopic,
        submittedMessage
      });
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      await loadNotifications();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not send enquiry right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappDigits = recipientPhone.replace(/[^0-9]/g, '') || '254706181466';

  const buildWhatsAppUrl = (customText?: string) => {
    const text =
      customText ||
      `Hello CampusStay, I have a housing enquiry.`;
    return `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(text)}`;
  };

  const buildMailtoUrl = (subject?: string, body?: string) => {
    const params = new URLSearchParams();
    if (subject) params.set('subject', subject);
    if (body) params.set('body', body);
    const qs = params.toString();
    return `mailto:${recipientEmail}${qs ? `?${qs}` : ''}`;
  };

  return (
    <section className="max-w-5xl mx-auto px-5 sm:px-8 pt-24 pb-12 text-[#F4EFE6] space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#F4EFE6]/[0.016] backdrop-blur-md border border-[#F4EFE6]/[0.07] rounded-3xl p-6 sm:p-7 space-y-5 shadow-[0_24px_60px_rgba(0,0,0,0.22)]">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.18em] font-semibold text-[#C9894B]">
              Get In Touch
            </span>
            <h1 className="text-2xl sm:text-3xl font-semibold font-display text-[#F4EFE6] mt-1">
              CampusStay Verification Desk
            </h1>
            <p className="text-xs sm:text-sm text-[#B8B1A5] mt-2 leading-relaxed">
              Reach our housing compliance desk directly for landlord KYC verification, student safety reports, or university campus housing support. Every submission logs directly to our verification queue and triggers instant notifications.
            </p>
          </div>

          <div className="space-y-3 text-xs text-[#F4EFE6]/90 pt-3 border-t border-[#F4EFE6]/[0.07]">
            <a
              href={buildMailtoUrl('CampusStay Verification & Housing Enquiry')}
              className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#1A1C18]/25 hover:bg-[#1A1C18]/45 border border-[#F4EFE6]/[0.05] transition-colors"
            >
              <Mail className="w-4 h-4 text-[#C9894B] shrink-0" />
              <span className="truncate font-medium">{recipientEmail}</span>
            </a>

            <a
              href={`tel:${recipientPhone}`}
              className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#1A1C18]/25 hover:bg-[#1A1C18]/45 border border-[#F4EFE6]/[0.05] transition-colors"
            >
              <Phone className="w-4 h-4 text-[#C9894B] shrink-0" />
              <span className="font-medium">{recipientPhone} (Calls & WhatsApp)</span>
            </a>

            <div className="flex items-center gap-2.5 px-2.5 py-1.5 text-[#B8B1A5]">
              <MapPin className="w-4 h-4 text-[#C9894B] shrink-0" />
              <span>Nairobi, Juja, Nakuru, Eldoret & Mombasa Support</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <a
              href={buildWhatsAppUrl('Hello CampusStay Verification Desk, I need assistance with student housing.')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl bg-[#4ADE80]/15 hover:bg-[#4ADE80]/25 border border-[#4ADE80]/30 text-xs font-bold text-[#F4EFE6] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#4ADE80]" />
              <span>WhatsApp Now</span>
            </a>
            <a
              href={buildMailtoUrl('CampusStay Direct Enquiry')}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl bg-[#F4EFE6]/[0.07] hover:bg-[#F4EFE6]/[0.15] border border-[#F4EFE6]/[0.08] text-xs font-bold text-[#F4EFE6] transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-[#C9894B]" />
              <span>Email Desk</span>
            </a>
          </div>

          {onOpenCompliance && (
            <button
              type="button"
              onClick={onOpenCompliance}
              className="w-full py-2.5 px-4 rounded-2xl bg-[#F4EFE6]/[0.06] hover:bg-[#F4EFE6]/[0.14] border border-[#F4EFE6]/[0.07] text-xs font-semibold text-[#F4EFE6] transition-colors cursor-pointer"
            >
              Open KDPA 2019 Data Rights & Privacy
            </button>
          )}
        </div>

        <div className="lg:col-span-7 bg-[#F4EFE6]/[0.016] backdrop-blur-md border border-[#F4EFE6]/[0.07] rounded-3xl p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.22)]">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-bold text-[#F4EFE6]">Send a Message</h2>
            <span className="text-[11px] font-mono text-[#B8B1A5]">
              Routes to {recipientEmail}
            </span>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-2xl bg-[#EF4444]/15 border border-[#EF4444]/35 text-xs text-[#FCA5A5] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {sentReceipt ? (
            <div className="p-6 rounded-2xl bg-[#1A1C18]/35 border border-[#4ADE80]/30 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-7 h-7 text-[#4ADE80] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#F4EFE6]">
                    {sentReceipt.emailSent
                      ? 'Enquiry Logged & Email Dispatched'
                      : 'Enquiry Logged to Verification Desk'}
                  </h3>
                  <p className="text-xs text-[#B8B1A5] leading-relaxed">
                    {sentReceipt.note}
                  </p>
                  <p className="text-[11px] font-mono text-[#C9894B]">
                    Ref: {sentReceipt.id} · Desk: {sentReceipt.recipientEmail} · {sentReceipt.recipientPhone}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#F4EFE6]/[0.07]">
                <a
                  href={buildWhatsAppUrl(
                    `CampusStay Enquiry [${sentReceipt.id}]\nTopic: ${sentReceipt.submittedTopic}\nFrom: ${sentReceipt.submittedName} (${sentReceipt.submittedEmail})\nMessage: ${sentReceipt.submittedMessage}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#4ADE80]/20 hover:bg-[#4ADE80]/30 border border-[#4ADE80]/35 text-xs font-bold text-[#F4EFE6] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#4ADE80]" />
                  <span>Ping WhatsApp ({recipientPhone})</span>
                  <ExternalLink className="w-3 h-3 opacity-75" />
                </a>

                <a
                  href={buildMailtoUrl(
                    `[CampusStay] ${sentReceipt.submittedTopic} — ${sentReceipt.submittedName}`,
                    `Reference: ${sentReceipt.id}\nFrom: ${sentReceipt.submittedName} (${sentReceipt.submittedEmail})\n\n${sentReceipt.submittedMessage}`
                  )}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#F4EFE6]/[0.08] hover:bg-[#F4EFE6]/[0.16] border border-[#F4EFE6]/[0.1] text-xs font-bold text-[#F4EFE6] transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-[#C9894B]" />
                  <span>Open Email App</span>
                  <ExternalLink className="w-3 h-3 opacity-75" />
                </a>
              </div>

              <button
                type="button"
                onClick={() => setSentReceipt(null)}
                className="px-5 py-2 rounded-2xl bg-[#F4EFE6] hover:bg-[#C9894B] text-[#1A1C18] text-xs font-bold cursor-pointer transition-colors"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#F4EFE6] mb-1">Full name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#1A1C18]/30 border border-[#F4EFE6]/[0.08] rounded-2xl text-[#F4EFE6] placeholder-[#B8B1A5]/50 focus:outline-none focus:border-[#C9894B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#F4EFE6] mb-1">Email address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.ac.ke"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#1A1C18]/30 border border-[#F4EFE6]/[0.08] rounded-2xl text-[#F4EFE6] placeholder-[#B8B1A5]/50 focus:outline-none focus:border-[#C9894B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#F4EFE6] mb-1">
                    Phone / WhatsApp (optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+254 7XX XXX XXX"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#1A1C18]/30 border border-[#F4EFE6]/[0.08] rounded-2xl text-[#F4EFE6] placeholder-[#B8B1A5]/50 focus:outline-none focus:border-[#C9894B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#F4EFE6] mb-1">Topic</label>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#1A1C18]/30 border border-[#F4EFE6]/[0.08] rounded-2xl text-[#F4EFE6] focus:outline-none focus:border-[#C9894B]"
                  >
                    <option>Student housing enquiry</option>
                    <option>Landlord listing verification (KYC)</option>
                    <option>Report misleading pricing or scam</option>
                    <option>KDPA 2019 data privacy request</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F4EFE6] mb-1">Message</label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#1A1C18]/30 border border-[#F4EFE6]/[0.08] rounded-2xl text-[#F4EFE6] placeholder-[#B8B1A5]/50 focus:outline-none focus:border-[#C9894B]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#F4EFE6] hover:bg-[#C9894B] disabled:opacity-60 text-[#1A1C18] font-bold text-xs cursor-pointer transition-colors"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>{submitting ? 'Sending Notification...' : 'Submit Enquiry'}</span>
              </button>
            </form>
          )}
        </div>
      </div>

      {notifications.length > 0 && (
        <div className="bg-[#F4EFE6]/[0.012] backdrop-blur-md border border-[#F4EFE6]/[0.06] rounded-3xl p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono uppercase tracking-[0.16em] font-semibold text-[#C9894B]">
              Recent Desk Queue Notifications ({notifications.length})
            </span>
            <span className="text-[11px] text-[#B8B1A5]">
              Routed to {recipientEmail} &amp; {recipientPhone}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {notifications.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl bg-[#1A1C18]/25 border border-[#F4EFE6]/[0.05] text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#F4EFE6] truncate">{item.topic}</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                </div>
                <p className="text-[11px] text-[#B8B1A5] truncate">
                  From {item.senderLabel} · {new Date(item.timestamp).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
