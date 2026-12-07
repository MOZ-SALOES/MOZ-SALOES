# Recuperação do histórico de migrations

## Fontes SQL originais recuperadas

As seis migrações históricas abaixo foram recuperadas directamente do campo `statements` da tabela `supabase_migrations.schema_migrations` do projecto de produção. O conteúdo SQL foi reposto nos ficheiros com os nomes e versões originais, sem reconstrução a partir do esquema actual:

- `20261122141630_add_independent_beauty_providers.sql`
- `20261123164401_add_optional_owner_profile_settings.sql`
- `20261124040110_admin_notifications_and_registration_triggers.sql`
- `20261124093624_private_owner_workspace_directory_access.sql`
- `20261124095621_promote_salon_accounts_to_owner.sql`
- `20261128092929_create_secure_push_subscriptions.sql`

O campo `statements` conserva o texto SQL aplicado pelo Supabase CLI. A recuperação foi feita sem executar novamente estas migrações na produção. Os testes verificam que cada ficheiro contém SQL executável e os elementos esperados.

## Histórico do MOZ MERCADO

As cinco fontes de marketplace `20261206115001`, `20261206115007`, `20261206115012`, `20261206115017` e `20261206115023` foram restauradas da branch histórica `feat/salon-posts-beauty-marketplace-clean` na PR #74. Também já constam no histórico de produção.

## Regra de segurança

Nunca marcar uma migração como aplicada sem executar o seu SQL. As fontes históricas agora estão disponíveis para novas instalações; em produção, onde já constam como aplicadas, o Supabase CLI não as executa novamente.
