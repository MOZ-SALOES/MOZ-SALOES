# Supabase — MOZ SALÕES

## Projecto de produção

- Project ref: `wxwbxvvjsgmsrukdfmzq`
- Região: London (`eu-west-2`)
- PostgreSQL: 17
- Estado consultado em 18-12-2026: `ACTIVE_HEALTHY`
- Configuração local: `supabase/config.toml`

Não confundir com o projecto antigo BEAUTY-MAP-MOZ (`wmcypueuaszizekaljok`) nem com o ambiente de staging MOZ-SALOES-STAGING (`ouiipczgpyhmabbzrxhp`).

## Estado verificado em 18-12-2026

- Histórico remoto: **53 versões de migração aplicadas**.
- As fontes SQL das migrações estão presentes em `supabase/migrations/`.
- Instalação limpa e verificação de prontidão de migrações passaram no CI em 18-12-2026.
- Foram encontradas 36 tabelas no schema `public`; todas tinham Row Level Security (RLS) activo.
- Bucket `salon-images`: leitura pública, limite de 5 MiB por ficheiro e MIME types JPEG, PNG e WebP.
- A definição `admin_settings.payments_enabled` está em `false`.

A verificação de segurança do Supabase identificou um aviso: a protecção contra palavras-passe comprometidas (Leaked Password Protection) está desactivada. Activar em Supabase Dashboard → Authentication → Security and Protection, após confirmar a configuração e testar o fluxo de registo e recuperação de conta. A verificação também apresentou índices informativos sem utilização observada; não os remover sem análise de carga e consulta.

## Migrações

- Migrações executáveis: `supabase/migrations/*.sql`.
- O histórico de produção deve corresponder às versões e nomes dos ficheiros.
- As fontes SQL originais recuperadas e as adaptações necessárias para instalação limpa estão documentadas em [recovery/README.md](./recovery/README.md).
- Os ficheiros em `supabase/recovery/reconstructed/` são notas de recuperação, não migrações executáveis.

Nunca executar novamente migrações aplicadas, inventar SQL histórico, mover notas de recuperação para `migrations/` ou usar `migration repair` para mascarar divergências. Qualquer alteração de esquema deve ser validada numa instalação limpa e, quando aplicável, no ambiente de staging antes da produção.

## Edge Functions

- `manage-push-subscription`: endpoint de gestão de subscrições de notificações, com JWT obrigatório.
- `send-notification-push`: envio de notificações push; validação própria do pedido no servidor.
- `pagar-create-payment` e `pagar-webhook`: endpoints históricos desactivados. Respondem com `HTTP 410` e não criam nem processam pagamentos. As versões-fonte de bloqueio estão em `supabase/functions/pagar-create-payment/` e `supabase/functions/pagar-webhook/`.

A presença de tabelas históricas `payments`, `payment_events`, `subscriptions` ou `wallet_transactions` não significa que o MOZ SALÕES processe dinheiro. Não activar pagamentos, carteiras, levantamentos ou webhooks de pagamentos. Contacto, negociação e pagamento do serviço acontecem fora da plataforma.

## Workflows

- `.github/workflows/repository-safety.yml`: guardrails do repositório e dos endpoints desactivados.
- `.github/workflows/supabase-fresh-install.yml`: instalação local limpa com todas as migrações.
- `.github/workflows/supabase-migration-pr-check.yml`: verifica a prontidão da base de produção quando as credenciais estão disponíveis.
- `.github/workflows/supabase-migrations.yml`: aplica apenas migrações pendentes depois de validar o histórico.

Segredos como `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_URL`, `service_role` e chaves secretas nunca devem ser colocados no frontend, no repositório ou no chat. Usar GitHub Actions Secrets e o cofre de segredos do Supabase.

## Operação económica

O projecto utiliza o plano gratuito e deve manter margem em relação aos limites de utilização. Evitar transferências repetidas de imagens, carregar apenas os dados necessários, manter cache adequada e verificar consumo antes de alterações que aumentem tráfego ou armazenamento.
