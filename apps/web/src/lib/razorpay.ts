export interface RazorpayOrderPayload {
  keyId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  cafeName: string;
  description: string;
  prefillContact?: string;
}

export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
    };
  }
}

let scriptPromise: Promise<void> | null = null;

function loadRazorpayScript(): Promise<void> {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve();
  }
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error('Could not load Razorpay Checkout. Check your internet connection or use manual UPI.'));
    };
    document.body.appendChild(s);
  });
  return scriptPromise;
}

export async function openRazorpayCheckout(
  payload: RazorpayOrderPayload
): Promise<RazorpaySuccessResponse> {
  await loadRazorpayScript();
  if (!window.Razorpay) {
    throw new Error('Razorpay Checkout failed to initialize.');
  }

  return new Promise<RazorpaySuccessResponse>((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: payload.keyId,
      amount: payload.amountPaise,
      currency: payload.currency || 'INR',
      name: 'TableBack',
      description: payload.description,
      order_id: payload.orderId,
      prefill: payload.prefillContact ? { contact: payload.prefillContact } : undefined,
      theme: { color: '#B58A42' },
      handler: (response: RazorpaySuccessResponse) => resolve(response),
      modal: {
        ondismiss: () => reject(new Error('Payment window closed before completion.')),
      },
    });
    rzp.on('payment.failed', (resp) => {
      reject(new Error(resp?.error?.description || 'Payment failed in Razorpay.'));
    });
    rzp.open();
  });
}
