import { api, getApiErrorMessage } from '../services/api';
import { Booking } from '../types';

declare global {
  interface Window {
    PayzoPlus?: {
      open: (options: Record<string, unknown>) => void;
    };
  }
}

export interface PayzoPlusOrderResponse {
  gateway: 'PayzoPlus';
  merchantId: string;
  apiKey: string;
  checkoutUrl: string;
  order: {
    id: string;
    amount: number;
    currency: string;
    receipt: string;
  };
  bookingId: string;
  bookingCode: string;
  prefill: {
    name: string;
    email: string;
    contact: string;
  };
}

export async function initiatePayzoPlusCheckout({
  bookingId,
  packageTitle,
  onVerified,
  onPendingOrFailed,
}: {
  bookingId: string;
  packageTitle: string;
  onVerified: (booking: Booking) => void;
  onPendingOrFailed: (message: string) => void;
}) {
  try {
    const { data: orderData } = await api.post<PayzoPlusOrderResponse>(
      '/payments/create-order',
      { bookingId }
    );

    const verifyPayload = async (resp: {
      payzoplus_order_id: string;
      payzoplus_payment_id: string;
      payzoplus_signature: string;
      paymentMethod?: string;
    }) => {
      try {
        const { data: verified } = await api.post('/payments/verify', {
          bookingId,
          ...resp,
        });
        onVerified(verified.booking);
      } catch (err) {
        onPendingOrFailed(getApiErrorMessage(err, 'PayzoPlus payment verification failed'));
      }
    };

    const recordFailure = async (reason: string) => {
      try {
        await api.post('/payments/failure', {
          bookingId,
          payzoplus_order_id: orderData.order.id,
          reason,
        });
      } finally {
        onPendingOrFailed(reason);
      }
    };

    if (window.PayzoPlus && typeof window.PayzoPlus.open === 'function') {
      window.PayzoPlus.open({
        merchantId: orderData.merchantId,
        apiKey: orderData.apiKey,
        orderId: orderData.order.id,
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        name: 'WanderWise AI',
        description: `${packageTitle} (${orderData.bookingCode})`,
        prefill: orderData.prefill,
        onSuccess: verifyPayload,
        onError: (err: { message?: string }) =>
          recordFailure(err?.message || 'PayzoPlus payment declined'),
        onClose: () =>
          recordFailure(
            'PayzoPlus checkout closed before payment completion. Retry anytime in My Bookings.'
          ),
      });
      return;
    }

    // Hosted PayzoPlus Checkout popup fallback
    const hostedUrl = `${orderData.checkoutUrl}?merchantId=${encodeURIComponent(
      orderData.merchantId
    )}&orderId=${encodeURIComponent(orderData.order.id)}&amount=${encodeURIComponent(
      String(orderData.order.amount)
    )}`;

    const popup = window.open(hostedUrl, 'payzoplus_checkout', 'width=520,height=680');
    if (!popup) {
      onPendingOrFailed(
        'Pop-up blocked by browser. Please allow pop-ups and retry PayzoPlus payment from My Bookings.'
      );
      return;
    }

    const onMessage = async (event: MessageEvent) => {
      const payload = event.data as {
        type?: string;
        payzoplus_order_id?: string;
        payzoplus_payment_id?: string;
        payzoplus_signature?: string;
        paymentMethod?: string;
        reason?: string;
      };
      if (!payload || typeof payload !== 'object') return;
      if (payload.type === 'PAYZOPLUS_PAYMENT_SUCCESS' && payload.payzoplus_payment_id) {
        window.removeEventListener('message', onMessage);
        popup.close();
        await verifyPayload({
          payzoplus_order_id: payload.payzoplus_order_id || orderData.order.id,
          payzoplus_payment_id: payload.payzoplus_payment_id,
          payzoplus_signature: payload.payzoplus_signature || '',
          paymentMethod: payload.paymentMethod,
        });
      } else if (payload.type === 'PAYZOPLUS_PAYMENT_FAILED') {
        window.removeEventListener('message', onMessage);
        popup.close();
        await recordFailure(payload.reason || 'PayzoPlus payment failed');
      }
    };
    window.addEventListener('message', onMessage);
  } catch (err) {
    onPendingOrFailed(
      getApiErrorMessage(err, 'PayzoPlus payment gateway is unavailable or unconfigured.')
    );
  }
}
