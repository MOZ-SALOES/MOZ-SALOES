/*
RECUPERACAO DOCUMENTAL — A FONTE ORIGINAL FOI RECUPERADA.
NAO E O SQL ORIGINAL EXECUTADO EM PRODUCAO COMPROVADO BYTE A BYTE; o ficheiro foi recuperado de uma branch historica e o estado actual apenas confirma compatibilidade.

Versao registada em producao: 20261128092929
Nome: create_secure_push_subscriptions

A fonte SQL original foi recuperada literalmente da branch historica
security-notifications-hardening e restaurada em:
supabase/migrations/20261128092929_create_secure_push_subscriptions.sql

A descricao abaixo serve como verificacao do estado observado em producao,
nao substitui a fonte original.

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
- A policy push_subscriptions_select_own permite SELECT apenas quando
  auth.uid() = user_id.
- anon/public nao tem acesso; authenticated nao tem INSERT/UPDATE/DELETE
  directo. Registo, renovacao e remocao sao feitos por Edge Function
  autenticada com credenciais de servidor.
- O indice unico do endpoint e a constraint
  push_subscriptions_endpoint_unique. Nao criar indice equivalente duplicado.

LIMITES:
- A fonte foi recuperada de uma branch historica; o registo de migrations
  no Supabase continua a guardar apenas versao e nome, nao um hash do SQL.
- Esta verificacao nao prova que os bytes executados historicamente sao
  identicos aos bytes recuperados, embora o estado observado seja compativel.
- Nao reaplicar esta migration em producao: a versao ja esta registada.
*/
