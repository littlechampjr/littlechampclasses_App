import RazorpayCheckout from "react-native-razorpay";
import { api } from "./api";
import { C } from "./theme";

type Order = { keyId: string; orderId: string; amount: number; currency: string };
type Payment = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };

/** The parent closed the payment sheet or the bank refused. */
export class PaymentCancelled extends Error {}

async function pay(order: Order, description: string, phone: string, verifyPath: string) {
  let payment: Payment;
  try {
    payment = (await RazorpayCheckout.open({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: "Little Champ Junior",
      description,
      prefill: { contact: `+91${phone}` },
      theme: { color: C.brand },
    })) as Payment;
  } catch {
    throw new PaymentCancelled();
  }
  await api(verifyPath, {
    body: {
      razorpay_order_id: payment.razorpay_order_id,
      razorpay_payment_id: payment.razorpay_payment_id,
      razorpay_signature: payment.razorpay_signature,
    },
  });
}

export async function bookDemo(p: { slug: string; title: string; batchId: string; grade: number; phone: string }) {
  const order = await api<Order>("/api/book-demo/create-order-as-user", {
    body: { courseSlug: p.slug, batchId: p.batchId, grade: p.grade },
  });
  await pay(order, `Demo · ${p.title}`, p.phone, "/api/book-demo/verify-payment");
}

export async function buyCourse(p: { slug: string; title: string; batchId: string; couponCode: string | null; phone: string }) {
  const order = await api<Order>(`/api/courses/${p.slug}/purchase/orders`, {
    body: { batchId: p.batchId, couponCode: p.couponCode },
  });
  await pay(order, p.title, p.phone, `/api/courses/${p.slug}/purchase/verify-payment`);
}
