/*
RECUPERACAO DOCUMENTAL — NAO E O SQL ORIGINAL.
Versao registada no Supabase de producao: 20261128092929
Nome registado: create_secure_push_subscriptions

O ficheiro SQL original nao foi encontrado no historico executavel do
repositorio. O registo de migracoes do Supabase fornece apenas version/name.

ESTADO ACTUAL VERIFICADO EM PRODUCAO:
- public.push_subscriptions existe com:
  id UUID PRIMARY KEY DEFAULT gen_random_uuid()
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
  endpoint TEXT NOT NULL UNIQUE
  p256dh TEXT NOT NULL
  auth TEXT NOT NULL
  user_agent TEXT NULL
  created_at, updated_at, last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
  disabled_at TIMESTAMPTZ NULL
- CHECK constraints limitam endpoint a 20..2048 caracteres,
  p256dh a 20..256 e auth a 8..128.
- Indice parcial push_subscriptions_active_user_idx:
  (user_id, last_seen_at DESC) WHERE disabled_at IS NULL.
- RLS esta activa.
- A unica policy directa e push_subscriptions_select_own:
  authenticated pode SELECT apenas quando auth.uid() = user_id.
- anon/public nao tem acesso; authenticated nao tem INSERT/UPDATE/DELETE
  directo. Registo, renovacao e remocao sao feitos por Edge Function
  autenticada com credenciais de servidor.
- O indice unico do endpoint ja existe como constraint
  push_subscriptions_endpoint_unique. Nao criar um segundo indice equivalente.

LIMITES:
- Esta descricao reflecte o estado actual observado, nao prova o SQL literal
  nem todas as decisoes da migracao original.
- Nao e uma migracao executavel.
- Nao copiar para supabase/migrations nem aplicar novamente em producao.
- A migracao 20261206075616_booking_counterproposals_and_push_notifications
  apenas reutiliza a tabela existente com CREATE TABLE IF NOT EXISTS e
  conserva a politica de escrita exclusiva do servidor.
*/
