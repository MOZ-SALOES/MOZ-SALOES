# MOZ-SALOES — MOZ SALÕES 🇲🇿

**MOZ SALÕES é uma iniciativa tecnológica moçambicana orientada ao desenvolvimento económico, à inclusão digital e à inovação**, começando pela economia da beleza. O directório é uma das portas de entrada: o ecossistema inclui ferramentas para profissionais, descoberta de oportunidades, formação, emprego, comércio entre empresas, colaboração tecnológica e programas para parceiros.

O projecto procura ligar salões, profissionais, clientes, programadores, universidades, fornecedores, instituições, patrocinadores, investidores e potenciais parceiros estratégicos. A visão é crescer com evidências verificáveis, participação local, segurança e sustentabilidade — sem cobrar aos salões e clientes pelo acesso às ferramentas essenciais e sem processar pagamentos de serviços dentro da plataforma.

## Participar no ecossistema

- **MOZ LABORATÓRIO:** catálogo com mais de 100 desafios de produto, engenharia, dados, segurança, formação, emprego, comércio, inclusão, sustentabilidade e expansão.
- **Portal de desenvolvedores:** [desenvolvedores.html](./desenvolvedores.html) — arquitectura, estado real das integrações, princípios de segurança e desafios técnicos.
- **MOZ IMPACTO:** [moz-impacto.html](./moz-impacto.html) — programas de parceria e preparação de notas conceptuais.
- **Ecossistema:** [ecossistema.html](./ecossistema.html) — caminhos para empresas, instituições, marcas e parceiros.
- **Oportunidades:** [oportunidades.html](./oportunidades.html) — patrocínio, investimento, licenciamento e avaliação estratégica.

O catálogo de desafios é uma carteira de oportunidades propostas, não uma declaração de vagas, bolsas, contratos, financiamento ou APIs públicas já disponíveis. Funcionalidades, integrações, métricas e resultados só devem ser anunciados como existentes depois de verificação.

## Modelo de sustentabilidade

As possibilidades a avaliar incluem patrocínios identificados, programas de capacitação financiados, projectos institucionais, serviços de implementação tecnológica, licenciamento e acordos de integração. Não anunciamos receitas, parceiros, utilizadores, impacto ou retorno que não estejam comprovados. A plataforma não intermedeia nem processa pagamentos de serviços de beleza e não cobra comissão sobre pagamentos externos.


## Projecto Supabase de produção

- Project ref: `wxwbxvvjsgmsrukdfmzq`
- Região: `eu-west-2` (London)
- Estado verificado: `ACTIVE_HEALTHY`
- PostgreSQL: 17
- Configuração CLI: `supabase/config.toml`

**Não confundir com o projecto antigo BEAUTY-MAP-MOZ**, cujo ref era `wmcypueuaszizekaljok`. O frontend `index.html` está agora configurado para o projecto correcto MOZ-SALOES.

## Base de dados

O histórico remoto contém 25 migrações históricas já aplicadas antes desta nova proposta. A tabela abaixo documenta essas versões; 20 ficheiros SQL de origem estão presentes no repositório, incluindo a migração de promoções ainda pendente. As fontes originais de seis migrações históricas ainda não foram recuperadas: `20261122141630`, `20261123164401`, `20261124040110`, `20261124093624`, `20261124095621` e `20261128092929`. Os ficheiros correspondentes em `supabase/migrations/` são placeholders documentais sem SQL executável. O workflow só permite `db push` depois de confirmar no banco de produção que as seis versões já estão aplicadas. Estes placeholders não servem para criar uma base nova; não inventar SQL histórico.

| Versão | Migração |
|---|---|
| 20261116142902 | create_moz_saloes_core |
| 20261116142926 | tighten_moz_saloes_access |
| 20261116143053 | lock_internal_trigger_functions |
| 20261116143243 | protect_salon_approval_fields |
| 20261116145347 | configure_silda_admin_profile_on_signup |
| 20261116145917 | enforce_pending_status_on_salon_creation |
| 20261116150303 | tighten_reviews_inquiries_reports_security |
| 20261116150701 | secure_salon_image_storage_ownership |
| 20261121170000 | seed_real_maputo_salons_pending |
| 20261121171000 | update_publication_plan_prices |
| 20261121173000 | add_maputo_salon_image |
| 20261121201500 | enable_moz_saloes_realtime |
| 20261121202500 | broadcast_public_directory_invalidations |
| 20261122141630 | add_independent_beauty_providers |
| 20261123164401 | add_optional_owner_profile_settings |
| 20261124040110 | admin_notifications_and_registration_triggers |
| 20261124093624 | private_owner_workspace_directory_access |
| 20261124095621 | promote_salon_accounts_to_owner |
| 20261127182024 | add_query_performance_indexes |
| 20261127182047 | remove_duplicate_inquiry_index |
| 20261127182951 | persistent_user_notifications |
| 20261127183605 | least_privilege_user_notifications |
| 20261127183742 | admin_appointment_notifications |
| 20261127183810 | extend_admin_notification_types |
| 20261128092929 | create_secure_push_subscriptions |
| 20261206075616 | booking_counterproposals_and_push_notifications |
| 20261206105738 | harden_appointments_customer_insert_scope |
| 20261206112152 | owner_managed_salon_promotions_validation |
| 20261206112314 | revoke_anon_promotion_redemption |
| 20261206115001 | salon_posts_and_beauty_marketplace |
| 20261206115007 | consolidate_marketplace_rls_and_indexes |
| 20261206115012 | marketplace_storage_read_policy |
| 20261206115017 | fix_marketplace_storage_path_policy |
| 20261206115023 | marketplace_column_privileges |
| 20261206170624 | revoke_anon_promotion_table_writes |

O sistema de notificações cria a tabela privada por utilizador `user_notifications`, com RLS, índices para histórico/avisos por ler e actualização em tempo real. Os proprietários recebem avisos de novas marcações; os clientes recebem avisos quando o pedido é aceite ou recusado; a administração recebe os eventos de entrada e decisão no painel administrativo.

Tabelas principais: `profiles`, `categories`, `salons`, `services`, `salon_images`, `salon_hours`, `appointments`, `user_notifications`, `admin_notifications`, `subscription_plans`, `subscriptions`, `payments`, `payment_events`, `wallet_transactions`, `promotions`, `promotion_salons`, `reviews`, `favorites`, `inquiries`, `reports`, `admin_settings` e `audit_logs`.

As 22 tabelas do schema público foram verificadas com RLS activo. O bucket `salon-images` existe e aceita imagens JPEG, PNG e WebP até 5 MB.

## Frontend

O ficheiro `index.html` usa a chave publishable pública do projecto MOZ-SALOES e as tabelas/colunas reais da base de dados:
- `categories.active` e `categories.sort_order`
- `salons.status`, `province`, `district`, `city`, `latitude` e `longitude`
- `services.active`, `salon_id`, `category_id` e `price_mzn`
- autenticação administrativa confirmada por `profiles.role = 'admin'`

A chave publishable pode estar no frontend; nunca colocar no código uma chave `service_role`, chave secreta ou password da base de dados.

## Administração e autenticação

O email administrativo configurado em `admin_settings` é o endereço do proprietário da plataforma; o nome configurado é Silda. O trigger `handle_new_user` atribui o papel `admin` ao email administrativo definido na função. O primeiro acesso administrativo exige que a conta seja criada/confirmada pelo link de autenticação enviado pelo Supabase.

No momento da auditoria não existia ainda utilizador autenticado nem perfil administrativo para esse email. Isso é esperado antes do primeiro registo. O endereço final do site deve ser adicionado à lista de Redirect URLs do Supabase Auth antes de testar o link mágico em produção.

## Ecossistema e colaboração

- [Hub do Ecossistema MOZ SALÕES](./ecossistema.html): formatos de activação para marcas, programas de formação, tecnologia, integração, investimento e avaliação estratégica.
- [Portal de desenvolvedores](./desenvolvedores.html): arquitectura de alto nível, oportunidades técnicas, regras de contribuição e estado real das APIs.
- [Estratégia de ecossistema, parcerias e desenvolvimento](./docs/ecossistema-parcerias-desenvolvedores.md): princípios, entregáveis, indicadores, due diligence e sequência de implementação.

A API pública, SDK e webhooks externos ainda não estão disponíveis. Não anunciar funcionalidades planeadas como serviços operacionais. As propostas comerciais devem definir escopo, entregáveis, responsabilidades, indicadores e condições; não se vendem dados pessoais nem posições orgânicas.

## Promoções temporárias por salão

O projecto inclui uma evolução para campanhas com início/fim, texto público, código, condições, limite de utilizações, cartão promocional no perfil, Radar de Promoções e métricas de interacção sem recolha de dados pessoais. A implementação e a migração de segurança estão descritas em [docs/promocoes-temporarias.md](./docs/promocoes-temporarias.md).

**Activação pendente:** a migração `20261205120000_owner_managed_salon_promotions.sql` ainda precisa de ser aplicada e verificada em produção. O workflow de migrações mantém o bloqueio de segurança existente devido a cinco fontes históricas ausentes. Não anunciar a gestão de promoções como activa até concluir essa activação e os testes de RLS.

## Workflows GitHub Actions

- `.github/workflows/repository-safety.yml`: verifica a referência do projecto e mantém ficheiros de recuperação fora das migrações executáveis.
- `.github/workflows/supabase-migrations.yml`: compara o histórico e aplica apenas migrações pendentes.
- `.github/workflows/supabase-schema-backup.yml`: exporta manualmente um backup do schema, sem dados.

Secrets necessários em **Settings → Secrets and variables → Actions**:
- `SUPABASE_ACCESS_TOKEN`
- `SUPABASE_DB_URL` (Session pooler IPv4)

Nunca partilhar estes valores no chat nem os guardar no repositório.

## Estado funcional e próximos passos

A base de dados de produção foi actualizada e verificada. O histórico remoto tem 24 migrações; o workflow automático mantém-se bloqueado em segurança até serem recuperadas as cinco fontes históricas indicadas acima. Existem salões publicados e pendentes, e já existe um perfil administrativo. O fluxo de notificações de marcações está preparado para proprietários, clientes e administração.

O site está publicado no GitHub Pages em https://moz-saloes.github.io/MOZ-SALOES/. As funcionalidades que dependem de autenticação e Internet continuam a exigir ligação activa; as notificações do painel são persistentes e actualizadas em tempo real enquanto a conta está ligada.

Pagamentos e levantamentos estão actualmente desactivados na configuração da plataforma. Não activar até a integração e os testes de M-Pesa/e-Mola estarem concluídos.

## Notas de recuperação

Os ficheiros em `supabase/recovery/` são documentação de recuperação e não migrações executáveis. Não os mover para `supabase/migrations/`, não executar e não usar `migration repair` com base nesses ficheiros.

## Estratégia de produto e expansão internacional

Consulta a [visão global e estratégia de produto](docs/estrategia-global-e-visao-de-produto.md) para o posicionamento de comparação de serviços, confiança, marcações, ferramentas para profissionais, patrocínios, IA responsável, API e expansão internacional.
