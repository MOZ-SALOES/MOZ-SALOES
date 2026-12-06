# Recuperação do histórico de migrations

## Fontes originais recuperadas

- `20261128092929_create_secure_push_subscriptions.sql`: fonte SQL original recuperada literalmente da branch histórica `security-notifications-hardening`. A versão está registada como aplicada em produção. O conteúdo recuperado define a tabela, restrições, índice, RLS e leitura exclusiva do próprio utilizador; a gestão de escrita permanece no backend.

## Fontes históricas ainda não recuperadas

As cinco versões abaixo continuam com placeholders documentais não executáveis:
- `20261122141630` — `add_independent_beauty_providers`
- `20261123164401` — `add_optional_owner_profile_settings`
- `20261124040110` — `admin_notifications_and_registration_triggers`
- `20261124093624` — `private_owner_workspace_directory_access`
- `20261124095621` — `promote_salon_accounts_to_owner`

As versões constam no histórico de produção, mas o registo Supabase guarda apenas versão/nome e não contém o SQL. As fontes originais não foram encontradas nas branches/PRs acessíveis consultadas.

**Não substituir estes cinco placeholders por SQL inventado nem executá-los.** Para provisionar uma base nova, é necessário preparar e validar um snapshot/schema baseline completo, separado do histórico de migrações de produção.

## Migrations de marketplace

As cinco fontes de marketplace `20261206115001`, `20261206115007`, `20261206115012`, `20261206115017` e `20261206115023` foram restauradas literalmente a partir da branch `feat/salon-posts-beauty-marketplace-clean` na PR #74. As versões já constavam no histórico de produção; os ficheiros são repostos para reconciliar o estado local com o remoto, não para reaplicação.
