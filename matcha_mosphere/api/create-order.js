import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      orderId,
      customerName,
      customerPhone,
      orderType,
      tableNumber,
      items,
      totalAmount
    } = req.body;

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
      return res.status(500).json({ error: error.message });
    }

    return res.status(200).json({ order: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}