export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'user' | 'admin';
  authProvider?: 'local' | 'google';
  avatar?: string;
  isActive?: boolean;
  createdAt?: string;
}

export interface Destination {
  _id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  region: string;
  travelScope?: 'Domestic' | 'International';
  category: string;
  image: string;
  gallery?: string[];
  startingPrice: number;
  bestTimeToVisit: string;
  bestSeasons: string[];
  popularAttractions: string[];
  isPopular: boolean;
  rating: number;
  packageCount?: number;
}

export interface ItineraryDay {
  day: number;
  title: string;
  description: string;
  meals: string[];
  stay: string;
}

export interface DepartureDate {
  _id: string;
  date: string;
  totalSeats: number;
  availableSeats: number;
}

export interface TravelPackage {
  _id: string;
  title: string;
  slug: string;
  destination: string | Destination;
  destinationName: string;
  description: string;
  highlights: string[];
  images: string[];
  days: number;
  nights: number;
  pricePerPerson: number;
  originalPrice?: number;
  hotelCategory: string;
  hotelBookingPartner?: string;
  hotelBookingIncluded?: boolean;
  packageType: string;
  travelScope?: 'Domestic' | 'International';
  isHoneymoonSpecial?: boolean;
  honeymoonPerks?: string[];
  addOnServices?: { name: string; price: number; description?: string }[];
  hotelDetails: {
    name: string;
    category: string;
    location: string;
    roomType: string;
    amenities: string[];
  };
  transportDetails: {
    mode: string;
    pickupDrop: string;
    localTransfers: string;
    notes?: string;
  };
  mealsIncluded: string;
  sightseeingDetails: string[];
  activities: string[];
  includedFacilities: string[];
  excludedFacilities: string[];
  itinerary: ItineraryDay[];
  departureDates: DepartureDate[];
  availableSeats: number;
  cancellationPolicy: string;
  rating: number;
  reviewsCount: number;
  bookingsCount: number;
  isTrending: boolean;
  isActive: boolean;
  pricePerDay?: number;
  valueScore?: number;
}

export interface Review {
  _id: string;
  user: { _id: string; name: string; email?: string } | null;
  package: string | { _id: string; title: string; destinationName?: string; slug?: string };
  rating: number;
  title: string;
  comment: string;
  isApproved: boolean;
  isFlagged: boolean;
  moderationNote?: string;
  createdAt: string;
}

export interface Coupon {
  _id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  maxDiscount?: number | null;
  minBookingAmount: number;
  expiryDate: string;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
}

export interface TravelerInput {
  fullName: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  idType: 'Aadhaar' | 'Passport' | 'PAN' | 'Driving License';
  idNumber: string;
}

export interface BookingPricing {
  pricePerPerson: number;
  subtotal: number;
  addOnsTotal?: number;
  taxesAndFees: number;
  discountAmount: number;
  couponCode?: string;
  totalAmount: number;
  currency: string;
}

export interface PaymentRecord {
  _id: string;
  gateway?: string;
  payzoplusOrderId: string;
  payzoplusPaymentId?: string;
  paymentMethod?: string;
  transactionId?: string;
  amount: number;
  status: 'Created' | 'Verified' | 'Failed' | 'Refunded';
  verifiedAt?: string;
}

export interface HotelBookingInfo {
  partnerType: 'OYO' | 'Hotel';
  partnerName: string;
  hotelName: string;
  roomType: string;
  voucherCode: string;
  status: 'Pending' | 'Confirmed' | 'Cancelled';
}

export interface Booking {
  _id: string;
  bookingId: string;
  user: string | User;
  package: TravelPackage;
  destination: { _id: string; name: string; slug: string };
  departureDateId: string;
  departureDate: string;
  travelersCount: number;
  travelers: TravelerInput[];
  contactEmail: string;
  contactPhone: string;
  specialRequests?: string;
  additionalServices?: { name: string; price: number }[];
  hotelBooking?: HotelBookingInfo;
  pricing: BookingPricing;
  status: 'Pending' | 'Confirmed' | 'Cancelled' | 'Completed';
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  payment?: PaymentRecord;
  cancelledAt?: string;
  cancellationReason?: string;
  refundAmount?: number;
  createdAt: string;
}

export interface ChatLink {
  label: string;
  url: string;
  type: string;
}

export interface ChatMessage {
  _id?: string;
  role: 'user' | 'assistant';
  content: string;
  links?: ChatLink[];
  provider?: string;
  createdAt?: string;
}

export interface CustomerEnquiry {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  enquiryType: 'General' | 'Honeymoon' | 'Custom Package' | 'Package Enquiry';
  destination?: string;
  travelDate?: string;
  budget?: string;
  packageTitle?: string;
  status: 'New' | 'In Review' | 'Resolved';
  createdAt: string;
}
