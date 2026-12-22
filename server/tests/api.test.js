import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDB, disconnectDB } from '../config/db.js';
import { createApp } from '../app.js';
import { runSeed } from '../utils/seed.js';
import { env } from '../config/env.js';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { Package } from '../models/Package.js';

let mongoServer;
let app;
let userToken;
let adminToken;
let seededPackages;

describe('WanderWise AI Backend API Integration Tests', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await connectDB(uri);
    const seedResult = await runSeed({ silent: true });
    seededPackages = seedResult.pkgMap;
    app = createApp();
  }, 60000);

  afterAll(async () => {
    await disconnectDB();
    if (mongoServer) await mongoServer.stop();
  });

  it('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  describe('Authentication & Role Security', () => {
    it('prevents users from registering themselves as admin', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Test Traveler',
        email: 'newtraveler@example.com',
        phone: '+91 9988776655',
        password: 'Password123',
        confirmPassword: 'Password123',
        acceptTerms: true,
        role: 'admin',
      });
      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
      expect(res.body.token).toBeTruthy();
      userToken = res.body.token;
    });

    it('prevents duplicate email registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Duplicate User',
        email: 'newtraveler@example.com',
        phone: '+91 9988776655',
        password: 'Password123',
        confirmPassword: 'Password123',
        acceptTerms: true,
      });
      expect(res.status).toBe(409);
    });

    it('rejects non-admin users from accessing admin stats', async () => {
      const res = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
    });

    it('authenticates seeded admin account', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: env.adminEmail,
        password: env.adminPassword,
      });
      expect(res.status).toBe(200);
      expect(res.body.user.role).toBe('admin');
      adminToken = res.body.token;
    });

    it('allows admin to access /api/admin/stats', async () => {
      const res = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.stats.totalDestinations).toBeGreaterThanOrEqual(10);
      expect(res.body.stats.totalPackages).toBeGreaterThanOrEqual(12);
    });
  });

  describe('Destinations, Packages & Comparison', () => {
    it('lists and filters destinations', async () => {
      const res = await request(app).get('/api/destinations?q=Manali');
      expect(res.status).toBe(200);
      expect(res.body.destinations.length).toBe(1);
      expect(res.body.destinations[0].name).toBe('Manali');
    });

    it('filters packages by maxPrice and sorts ascending', async () => {
      const res = await request(app).get('/api/packages?maxPrice=15000&sort=price_asc');
      expect(res.status).toBe(200);
      expect(res.body.packages.length).toBeGreaterThan(0);
      for (const pkg of res.body.packages) {
        expect(pkg.pricePerPerson).toBeLessThanOrEqual(15000);
      }
    });

    it('filters international & honeymoon special packages', async () => {
      const intlRes = await request(app).get('/api/packages?travelScope=International');
      expect(intlRes.status).toBe(200);
      expect(intlRes.body.packages.length).toBeGreaterThanOrEqual(2);

      const hmRes = await request(app).get('/api/packages?honeymoonOnly=true');
      expect(hmRes.status).toBe(200);
      expect(hmRes.body.packages.length).toBeGreaterThanOrEqual(4);
    });

    it('compares packages and highlights transparent bestValueId', async () => {
      const pkgA = seededPackages['manali-snow-solang-valley-escape'];
      const pkgB = seededPackages['goa-sun-sand-spice-retreat'];
      const res = await request(app).get(`/api/packages/compare?ids=${pkgA._id},${pkgB._id}`);
      expect(res.status).toBe(200);
      expect(res.body.packages.length).toBe(2);
      expect(res.body.bestValueId).toBeTruthy();
    });
  });

  describe('Booking, Seat Validation, Coupon, OYO/Hotel Stay & PayzoPlus Verification', () => {
    let createdBookingId;

    it('validates coupon calculation', async () => {
      const res = await request(app).post('/api/coupons/validate').send({
        code: 'WANDER15',
        pricePerPerson: 12499,
        travelersCount: 2,
      });
      expect(res.status).toBe(200);
      expect(res.body.pricing.discountAmount).toBe(3500);
    });

    it('prevents overbooking beyond available seats', async () => {
      const pkg = seededPackages['manali-snow-solang-valley-escape'];
      const dep = pkg.departureDates[0];
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          packageId: String(pkg._id),
          departureDateId: String(dep._id),
          travelersCount: 19,
          travelers: Array.from({ length: 19 }, (_, idx) => ({
            fullName: `Traveler ${idx + 1}`,
            age: 26,
            gender: 'Male',
          })),
          contactEmail: 'newtraveler@example.com',
          contactPhone: '+91 9988776655',
        });
      expect(res.status).toBe(409);
    });

    it('creates a valid booking and decrements seats atomically', async () => {
      const pkg = seededPackages['manali-snow-solang-valley-escape'];
      const dep = pkg.departureDates[0];
      const seatsBefore = dep.availableSeats;

      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          packageId: String(pkg._id),
          departureDateId: String(dep._id),
          travelersCount: 2,
          travelers: [
            { fullName: 'Test Traveler', age: 28, gender: 'Male' },
            { fullName: 'Partner Traveler', age: 27, gender: 'Female' },
          ],
          contactEmail: 'newtraveler@example.com',
          contactPhone: '+91 9988776655',
          couponCode: 'EARLYBIRD10',
          hotelBookingPartnerType: 'OYO',
        });

      expect(res.status).toBe(201);
      expect(res.body.booking.bookingId).toMatch(/^WW-\d{4}-[A-F0-9]{6}$/);
      expect(res.body.booking.status).toBe('Pending');
      expect(res.body.booking.paymentStatus).toBe('Pending');
      expect(res.body.booking.hotelBooking.partnerType).toBe('OYO');
      expect(res.body.booking.hotelBooking.voucherCode).toMatch(/^OYO-/);
      createdBookingId = res.body.booking._id;

      const updatedPkg = await Package.findById(pkg._id);
      const updatedDep = updatedPkg.departureDates.id(dep._id);
      expect(updatedDep.availableSeats).toBe(seatsBefore - 2);
    });

    it('rejects payment verification with tampered PayzoPlus signature and accepts valid HMAC-SHA256 signature', async () => {
      env.payzoplusSecretKey = 'test_secret_123456';
      const booking = await Booking.findById(createdBookingId);
      const payment = await Payment.create({
        booking: booking._id,
        user: booking.user,
        gateway: 'PayzoPlus',
        payzoplusOrderId: 'pz_order_test_999',
        amount: booking.pricing.totalAmount,
        amountInPaise: booking.pricing.totalAmount * 100,
        status: 'Created',
      });
      booking.payment = payment._id;
      await booking.save();

      // Tampered signature must fail
      const badRes = await request(app)
        .post('/api/payments/verify')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          bookingId: String(booking._id),
          payzoplus_order_id: 'pz_order_test_999',
          payzoplus_payment_id: 'pz_pay_test_777',
          payzoplus_signature: 'tampered_signature_hex',
        });
      expect(badRes.status).toBe(400);

      // Valid HMAC signature must confirm booking and OYO/Hotel voucher
      const validSig = crypto
        .createHmac('sha256', 'test_secret_123456')
        .update('pz_order_test_999|pz_pay_test_777')
        .digest('hex');

      const goodRes = await request(app)
        .post('/api/payments/verify')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          bookingId: String(booking._id),
          payzoplus_order_id: 'pz_order_test_999',
          payzoplus_payment_id: 'pz_pay_test_777',
          payzoplus_signature: validSig,
          paymentMethod: 'UPI',
        });

      expect(goodRes.status).toBe(200);
      expect(goodRes.body.booking.status).toBe('Confirmed');
      expect(goodRes.body.booking.paymentStatus).toBe('Paid');
      expect(goodRes.body.booking.hotelBooking.status).toBe('Confirmed');
    });
  });

  describe('AI Travel Assistant & Contact APIs', () => {
    it('answers budget queries using real database records and grounded links', async () => {
      const res = await request(app).post('/api/ai/chat').send({
        sessionId: 'test-session-01',
        message: 'Suggest a 5-day trip under 15000',
      });
      expect(res.status).toBe(200);
      expect(res.body.reply.content).toContain('₹');
      expect(res.body.reply.links.length).toBeGreaterThan(0);
    });

    it('blocks NoSQL operator injection payloads safely', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: { $gt: '' },
        password: 'test',
      });
      expect(res.status).toBe(400);
    });

    it('submits contact message cleanly', async () => {
      const res = await request(app).post('/api/contact').send({
        name: 'Rohan Verma',
        email: 'rohan@example.com',
        subject: 'Group booking inquiry',
        message: 'Looking for a 12-person customized Ladakh itinerary in June.',
      });
      expect(res.status).toBe(201);
      expect(res.body.ticketId).toBeTruthy();
    });

    it('submits personalized honeymoon enquiry cleanly', async () => {
      const res = await request(app).post('/api/enquiries').send({
        name: 'Ananya & Kabir',
        email: 'ananya@example.com',
        phone: '+91 9876543210',
        enquiryType: 'Honeymoon',
        destination: 'Maldives',
        travelDate: 'February 2027',
        budget: '₹1,20,000',
        subject: 'Honeymoon Package Enquiry - Maldives',
        message: 'Interested in an overwater villa with candlelight sandbank dinner.',
      });
      expect(res.status).toBe(201);
      expect(res.body.ticketId).toBeTruthy();
    });
  });
});
