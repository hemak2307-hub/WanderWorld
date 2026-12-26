import { useState } from 'react';
import { AlertCircle, Info, Mail, MapPin, Send } from 'lucide-react';
import EditorialHeader from '../components/common/EditorialHeader';
import Button from '../components/common/Button';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setSubmitted(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (form.name.trim().length < 2) nextErrors.name = 'Please enter your name.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (form.message.trim().length < 10) {
      nextErrors.message = 'Please include a message of at least 10 characters.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmitted(false);
      return;
    }

    setErrors({});
    setSubmitted(true);
  };

  return (
    <>
      <EditorialHeader
        eyebrow="Correspondence"
        title={
          <>
            Contact <span className="italic text-[#E9D9B8]">Us</span>
          </>
        }
        description="Questions about WANDERWORLD, editorial collaborations, or upcoming Step 2 features — reach out using the form below."
        minHeight="min-h-[38vh] lg:min-h-[42vh]"
      />

      <section className="bg-[#0E0E0F] py-16 lg:py-24">
        <div className="mx-auto grid max-w-6xl gap-14 px-6 lg:grid-cols-12 lg:px-12">
          <div className="space-y-8 lg:col-span-5">
            <div>
              <p className="text-[0.68rem] uppercase tracking-[0.26em] text-[#C8A45D]">
                Editorial Desk
              </p>
              <p className="mt-3 text-sm leading-[1.8] text-[#C2B8A8]">
                Direct message delivery will be wired to a server-side endpoint in Step 2. Until then, this form validates your inquiry locally without sending external mail.
              </p>
            </div>
            <div className="space-y-5 border-t border-[#F3EBDD]/12 pt-8 text-sm">
              <div className="flex items-start gap-3.5">
                <Mail className="mt-0.5 h-4 w-4 text-[#C8A45D]" aria-hidden="true" />
                <div>
                  <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[#9A9082]">
                    General Inquiries (Placeholder)
                  </p>
                  <p className="mt-1 text-[#F3EBDD]">concierge@wanderworld.example</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <MapPin className="mt-0.5 h-4 w-4 text-[#A8684A]" aria-hidden="true" />
                <div>
                  <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[#9A9082]">
                    Presence
                  </p>
                  <p className="mt-1 text-[#F3EBDD]">Remote-first, global perspective</p>
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6 border border-[#F3EBDD]/14 bg-[#141416] p-7 sm:p-10 lg:col-span-7"
          >
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
                >
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={form.name}
                  onChange={handleChange('name')}
                  placeholder="Your name"
                  className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                />
                {errors.name && (
                  <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{errors.name}</span>
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
                >
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={form.email}
                  onChange={handleChange('email')}
                  placeholder="you@example.com"
                  className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
                />
                {errors.email && (
                  <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{errors.email}</span>
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-subject"
                className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
              >
                Subject (Optional)
              </label>
              <input
                id="contact-subject"
                type="text"
                value={form.subject}
                onChange={handleChange('subject')}
                placeholder="Partnerships, feedback, or general question"
                className="mt-2 w-full border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="block text-[0.68rem] uppercase tracking-[0.24em] text-[#C8A45D]"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                value={form.message}
                onChange={handleChange('message')}
                placeholder="Write your note..."
                className="mt-2 w-full resize-y border border-[#F3EBDD]/18 bg-[#0E0E0F] px-4 py-3 text-sm text-[#F3EBDD] placeholder:text-[#9A9082] focus:border-[#C8A45D] focus:outline-none"
              />
              {errors.message && (
                <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#E29876]">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{errors.message}</span>
                </p>
              )}
            </div>

            <Button type="submit" variant="primary">
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Validate Message</span>
            </Button>

            {submitted && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-3 border border-[#C8A45D]/40 bg-[#171614] p-4 text-xs leading-relaxed text-[#F3EBDD]"
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]" aria-hidden="true" />
                <span>
                  Your message passed validation. Backend delivery is not connected yet in Step 1, so nothing was transmitted externally.
                </span>
              </div>
            )}
          </form>
        </div>
      </section>
    </>
  );
}
