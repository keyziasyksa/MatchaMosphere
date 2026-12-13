import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({
      error: 'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables'
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const {
      orderId,
      customerName,
      customerPhone,
      orderType,
      tableNumber,
      items,
      totalAmount
    } = body;

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data, error } = await supabase
      .from('orders')
      .insert([{
        order_id: orderId,
        customer_name: customerName,
        customer_phone: customerPhone,
        order_type: orderType,
        table_number: tableNumber || null,
        items,
        total_amount: totalAmount,
        payment_status: 'PENDING',
        order_status: 'MENUNGGU_BAYAR'
      }])
      .select()
      .single();

    if (error) {
      return res.status(500).json({
        error: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
    }

    return res.status(200).json({ order: data });
  } catch (err) {
    return res.status(500).json({
      error: err?.message || 'Unexpected server error'
    });
  }
}