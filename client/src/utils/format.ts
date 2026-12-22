export function formatINR(amount: number | undefined | null): string {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

export function formatDate(dateStr: string | Date | undefined): string {
  if (!dateStr) return 'N/A';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const FALLBACK_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#123B5D"/>
          <stop offset="100%" stop-color="#20B8A9"/>
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#g)"/>
      <path d="M0 390 L180 250 L330 350 L500 200 L660 320 L800 230 L800 500 L0 500 Z" fill="rgba(255,255,255,0.14)"/>
      <circle cx="640" cy="120" r="46" fill="#FF9F43" opacity="0.85"/>
      <text x="50%" y="52%" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="26" font-weight="700">WanderWise AI</text>
    </svg>`
  );

export function handleImageError(e: React.SyntheticEvent<HTMLImageElement>) {
  const target = e.currentTarget;
  if (target.dataset.fallbackApplied) return;
  target.dataset.fallbackApplied = 'true';
  target.src = FALLBACK_IMAGE;
}

export function getPasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score, label: 'Weak', color: 'bg-rose-500' };
  if (score === 2) return { score, label: 'Fair', color: 'bg-[#FF9F43]' };
  if (score === 3) return { score, label: 'Good', color: 'bg-[#20B8A9]' };
  return { score, label: 'Strong', color: 'bg-emerald-600' };
}
