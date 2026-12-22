import { useState } from 'react';
import { ChevronDown, Mail, MapPin, Phone, Send } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const FAQS = [
  {
    q: 'How does the WanderWise AI cancellation & refund policy work?',
    a: 'Cancel 15 or more days before departure for a 95% refund, 7–14 days before departure for a 50% refund, and cancellations within 7 days of departure are non-refundable. Reserved seats are released automatically.',
  },
  {
    q: 'Are PayzoPlus payments safe and verified?',
    a: 'Yes. Every payment creates a server-side PayzoPlus order and requires cryptographic HMAC-SHA256 signature verification on our backend before a booking is marked Confirmed. We never store card numbers or CVVs.',
  },
  {
    q: 'Can I compare multiple travel packages before booking?',
    a: 'Yes! Use the Compare button on any package card or visit the Compare page to evaluate up to 4 packages side-by-side with our transparent Best Value score.',
  },
  {
    q: 'Do package prices include flights or trains?',
    a: 'Unless explicitly noted under Included Facilities, packages cover accommodation, specified meals, local sightseeing cabs, and airport/station pickup & drop. Check each package’s Included/Excluded tabs for exact clarity.',
  },
];

export default function ContactPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/contact', form);
      setSubmittedTicket(data.ticketId);
      showToast(data.message || 'Message sent!', 'success');
      setForm({ name: user?.name || '', email: user?.email || '', subject: '', message: '' });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to send message'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <span className="text-xs font-bold uppercase tracking-wider text-[#20B8A9]">
          24/7 Traveler Support
        </span>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-[#123B5D] sm:text-4xl">
          Contact & Support Desk
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
          Need help customizing an itinerary, applying a group discount, or managing an existing
          booking? Reach out anytime.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-3">
        {/* Contact Info + FAQs */}
        <div className="space-y-6 lg:col-span-1">
          <div className="rounded-3xl bg-[#123B5D] p-6 text-white shadow-card">
            <h2 className="font-display text-lg font-bold">Direct Channels</h2>
            <div className="mt-5 space-y-4 text-sm text-slate-200">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 text-[#20B8A9]" />
                <div>
                  <p className="text-xs text-slate-400">Support Email</p>
                  <p className="font-semibold text-white">palaryan7546@gmail.com</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 text-[#20B8A9]" />
                <div>
                  <p className="text-xs text-slate-400">Toll-Free Helpline</p>
                  <p className="font-semibold text-white">+91 91091 63433</p>
                  <p className="font-semibold text-white">+91 94069 23870</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 text-[#20B8A9]" />
                <div>
                  <p className="text-xs text-slate-400">Headquarters</p>
                  <p className="font-semibold text-white">
                    23/11 MIG Colony, Near LIG Square, Indore (M.P.)
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-[#123B5D]">
              Frequently Asked Questions
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              {FAQS.map((faq, idx) => (
                <div key={idx} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="flex w-full items-center justify-between gap-2 text-left text-sm font-semibold text-[#172B4D]"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${openFaq === idx ? 'rotate-180 text-[#20B8A9]' : ''
                        }`}
                    />
                  </button>
                  {openFaq === idx && (
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{faq.a}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#123B5D]">
              Send Us a Message
            </h2>

            {submittedTicket && (
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                Support ticket <span className="font-mono font-bold">{submittedTicket}</span>{' '}
                created! We’ll respond shortly.
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="mb-1.5 block text-xs font-semibold">
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    minLength={2}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Priya Mehta"
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="mb-1.5 block text-xs font-semibold">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="priya@example.com"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="mb-1.5 block text-xs font-semibold">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  minLength={3}
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Custom group itinerary or booking support"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="mb-1.5 block text-xs font-semibold">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  minLength={10}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us about your travel dates, destination, or booking ID..."
                  className="input-field"
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary px-6 py-3">
                <Send className="h-4 w-4" />
                {submitting ? 'Sending Message...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
