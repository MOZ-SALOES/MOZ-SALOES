const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};

Deno.serve((req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  return new Response(JSON.stringify({
    error: "payment_service_disabled",
    message: "MOZ SALÕES não processa pagamentos. Contacte o salão directamente para combinar o atendimento e o pagamento fora da plataforma."
  }), { status: 410, headers });
});
