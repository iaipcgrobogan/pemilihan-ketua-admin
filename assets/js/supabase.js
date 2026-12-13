
const SUPABASE_URL =
  "https://benuawmjmfoijioheeil.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_IA5IlDh-63orGo4Ws2xDJg_IavfKKUW";

const { createClient } = window.supabase;

window.db = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
