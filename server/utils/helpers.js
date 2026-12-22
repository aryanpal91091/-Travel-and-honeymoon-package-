import crypto from 'crypto';

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function generateBookingId() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `WW-${year}-${suffix}`;
}

export function calculateBookingPricing({
  pricePerPerson,
  travelersCount,
  coupon,
  addOnsTotal = 0,
}) {
  const subtotal = Math.round(pricePerPerson * travelersCount);
  const addOnsAmount = Math.max(0, Math.round(addOnsTotal));
  const taxableBase = subtotal + addOnsAmount;
  const taxesAndFees = Math.round(taxableBase * 0.05); // 5% GST on tour packages

  let discountAmount = 0;
  let couponCode = '';

  if (coupon) {
    if (coupon.discountType === 'percentage') {
      discountAmount = Math.round((subtotal * coupon.discountValue) / 100);
      if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
        discountAmount = coupon.maxDiscount;
      }
    } else if (coupon.discountType === 'flat') {
      discountAmount = Math.min(subtotal, Math.round(coupon.discountValue));
    }
    couponCode = coupon.code;
  }

  const totalAmount = Math.max(0, taxableBase + taxesAndFees - discountAmount);

  return {
    pricePerPerson,
    subtotal,
    addOnsTotal: addOnsAmount,
    taxesAndFees,
    discountAmount,
    couponCode,
    totalAmount,
    currency: 'INR',
  };
}
