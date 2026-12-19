import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace('Bearer ', '').trim();
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData?.user) {
    return res.status(401).json({ error: 'Sesi admin tidak valid' });
  }

  const { action, orderId } = req.body;

  if (action === 'LIST') {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ orders: data });
  }

  if (action === 'CONFIRM_PAID') {
    const { error } = await supabase
      .from('orders')
      .update({ payment_status: 'PAID', order_status: 'DIPROSES' })
      .eq('order_id', orderId);

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ success: true });
  }

  if (action === 'COMPLETE_ORDER') {
    const { error } = await supabase
      .from('orders')
      .update({ order_status: 'SELESAI' })
      .eq('order_id', orderId);

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ success: true });
  }

  if (action === 'REJECT_ORDER') {
    const { error } = await supabase
      .from('orders')
      .update({ payment_status: 'DITOLAK', order_status: 'BATAL' })
      .eq('order_id', orderId);

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ success: true });
  }

  return res.status(400).json({ error: 'Action tidak dikenal' });
}
