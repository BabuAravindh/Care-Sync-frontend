import { api } from '../api/api';

export function openCheckout({ appointment, payment, user, appName, onPaid, onFailed }) {
  if (!window.Razorpay) { onFailed('The payment window could not load. Check your internet and try again.'); return; }
  let finished = false;
  const finish = (fn, arg) => { if (!finished) { finished = true; fn(arg); } };

  const rzp = new window.Razorpay({
    key: payment.keyId,
    amount: payment.amount,
    currency: payment.currency,
    order_id: payment.orderId,
    name: appName,
    description: `Appointment with Dr. ${appointment.doctor.name}`,
    prefill: { name: user.name, email: user.email },
    handler: async (resp) => {
      try {
        await api('/payments/verify', { method: 'POST', body: {
          appointmentId: appointment.id,
          razorpay_order_id: resp.razorpay_order_id,
          razorpay_payment_id: resp.razorpay_payment_id,
          razorpay_signature: resp.razorpay_signature,
        } });
        finish(onPaid);
      } catch (e) { finish(onFailed, e.message); }
    },
    modal: { ondismiss: () => finish(onFailed, 'Payment not completed. You can pay from My appointments before the time runs out.') },
  });
  rzp.on('payment.failed', (r) => finish(onFailed, r.error?.description || 'Payment failed. You can try again.'));
  rzp.open();
}
