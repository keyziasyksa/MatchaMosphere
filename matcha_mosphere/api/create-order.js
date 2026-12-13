import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return res.status(500).json({
        error: 'ENV_MISSING',
        hasUrl: Boolean(supabaseUrl),
        hasServiceRole: Boolean(serviceRoleKey)
      });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const payload = {
      order_id: body.orderId ?? body.order_id ?? null,
      customer_name: body.customerName ?? body.customer_name ?? null,
      customer_phone: body.customerPhone ?? body.customer_phone ?? null,
      order_type: body.orderType ?? body.order_type ?? null,
      table_number: body.tableNumber ?? body.table_number ?? null,
      items: body.items ?? [],
      total_amount: Number(body.totalAmount ?? body.total_amount ?? 0),
      payment_status: 'PENDING',
      order_status: 'MENUNGGU_BAYAR'
    };

    const { data, error } = await supabase
      .from('orders')
      .insert([payload])
      .select()
      .single();

    if (error) {
      return res.status(500).json({
        error: 'SUPABASE_INSERT_ERROR',
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
    }

    return res.status(200).json({ order: data });
  } catch (err) {
    return res.status(500).json({
      error: 'HANDLER_EXCEPTION',
      message: err?.message || String(err)
    });
  }
}
