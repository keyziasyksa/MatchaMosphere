import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
  const { orderId } = req.query;
  if (!orderId) {
    return res.status(400).json({ error: 'orderId wajib diisi' });
  }

  const { data, error } = await supabase
    .from('orders')
    .select('order_id, payment_status, order_status')
    .eq('order_id', orderId)
    .single();

  if (error || !data) {
    return res.status(404).json({ error: 'Pesanan tidak ditemukan' });
  }

  return res.status(200).json(data);
}