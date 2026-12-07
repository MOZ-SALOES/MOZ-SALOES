# Recuperação do histórico de migrations

## Fontes SQL originais recuperadas

Oito migrações históricas foram recuperadas directamente do campo `statements` da tabela `supabase_migrations.schema_migrations` do projecto de produção. O conteúdo foi reposto nos ficheiros com os nomes e versões originais, sem reconstrução:

- `20261122141630_add_independent_beauty_providers.sql`
- `20261123164401_add_optional_owner_profile_settings.sql`
- `20261124040110_admin_notifications_and_registration_triggers.sql`
- `20261124093624_private_owner_workspace_directory_access.sql`
- `20261124095621_promote_salon_accounts_to_owner.sql`
- `20261127183742_admin_appointment_notifications.sql`
- `20261127183810_extend_admin_notification_types.sql`
- `20261128092929_create_secure_push_subscriptions.sql`

Os testes Playwright comparam os SHA-256 dos oito ficheiros com os hashes calculados directamente na base de produção.

## Compatibilidade de instalação limpa: índices de marcações

A migração original `20261127182024_add_query_performance_indexes.sql` foi arquivada integralmente em `supabase/recovery/20261127182024_original_add_query_performance_indexes.sql`.

A versão operacional da migração agora verifica se `public.appointments` já existe antes de criar os dois índices dessa tabela. Isto evita falha numa instalação limpa, porque a tabela só é criada na migração `20261206075616`. A nova migração `20261207064500_add_appointments_query_indexes_after_table_creation.sql` cria os dois índices depois da criação da tabela. Em produção, onde os índices já existiam, a nova migração é idempotente.

## Compatibilidade de instalação limpa: notificações de marcações

A fonte original de `20261127182951_persistent_user_notifications.sql` foi arquivada em `supabase/recovery/20261127182951_original_persistent_user_notifications.sql`. A versão operacional verifica se `public.appointments` já existe antes de criar o trigger de marcações. Numa instalação limpa, o trigger é criado pela migração posterior `20261206075616`, que também actualiza a função de notificações. Isto evita referenciar uma tabela ainda não criada.

## Histórico do MOZ MERCADO

As cinco fontes de marketplace `20261206115001`, `20261206115007`, `20261206115012`, `20261206115017` e `20261206115023` foram restauradas da branch histórica `feat/salon-posts-beauty-marketplace-clean` na PR #74. Também já constam no histórico de produção.

## Regra de segurança

Nunca marcar uma migração como aplicada sem executar o seu SQL. As fontes originais recuperadas permanecem disponíveis para auditoria. A instalação limpa é testada com um administrador temporário criado apenas no PostgreSQL local de CI; nenhum utilizador de teste é criado em produção.
