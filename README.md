# MOZ SALÕES 🇲🇿

**MOZ SALÕES** é uma iniciativa tecnológica moçambicana que liga clientes, salões e profissionais de beleza, criando também espaços de colaboração, emprego, comércio e desenvolvimento do sector.

- **Site público:** https://moz-saloes.github.io/MOZ-SALOES/
- **Idioma:** Português (Moçambique)
- **Modelo:** acesso gratuito às ferramentas essenciais; contacto e negociação entre cliente e salão acontecem directamente, fora da plataforma.
- **Regra financeira:** a plataforma não processa pagamentos de serviços, não mantém carteiras, não faz levantamentos e não cobra comissões sobre pagamentos externos.

## Áreas do ecossistema

O repositório inclui o directório público, perfis e ferramentas para profissionais, marcações, comunidade, oportunidades de emprego, mercado de contacto entre empresas, parcerias e impacto. A disponibilidade de cada fluxo depende das integrações e permissões necessárias; funcionalidades planeadas não devem ser anunciadas como operacionais sem verificação.

- [Ecossistema](./ecossistema.html)
- [MOZ EMPREGO](./moz-emprego.html)
- [MOZ NEGÓCIOS](./moz-negocios.html)
- [MOZ PARCERIAS](./moz-parceiros.html)
- [MOZ IMPACTO](./moz-impacto.html)
- [Portal de desenvolvedores](./desenvolvedores.html)

Não anunciar APIs públicas, SDK, webhooks para terceiros, parceiros, receitas, utilizadores ou impacto sem evidência verificável. Não publicar dados pessoais nem métricas estimadas como resultados reais.

## Produção — verificação de 18-12-2026

- Repositório público, branch principal `main`.
- Site publicado em GitHub Pages.
- Commit de produção verificado: `5c8025c8acf1579749b3c6cbc616b470698974f3`.
- GitHub Pages, Playwright desktop/mobile, CodeQL e Repository Safety passaram nesse commit.
- O workflow de instalação limpa do Supabase e a verificação de prontidão das migrações passaram em 18-12-2026, antes da última alteração apenas de conteúdo.
- Projecto Supabase de produção: `wxwbxvvjsgmsrukdfmzq`, região London (`eu-west-2`), PostgreSQL 17, estado `ACTIVE_HEALTHY`.
- O histórico remoto contém 53 versões de migração; as fontes SQL correspondentes estão presentes no repositório.
- As 36 tabelas encontradas no schema `public` tinham RLS activo na verificação.
- O bucket `salon-images` está configurado como público para leitura de imagens, com limite de 5 MiB e tipos JPEG, PNG e WebP.

### Segurança e limitações conhecidas

A verificação Supabase de 18-12-2026 identificou um aviso: **Leaked Password Protection está desactivada** no Supabase Auth. Recomenda-se activá-la nas definições de segurança de autenticação antes de aumentar a escala de registos. Os restantes controlos de segurança, desempenho e saúde foram consultados; existem avisos informativos de índices ainda não utilizados, que devem ser avaliados com dados reais antes de remover índices.

Os testes automatizados não substituem a validação de uma conta real de cliente, de proprietário e de administrador em produção, nem comprovam a disponibilidade permanente de serviços externos ou dispositivos de notificação. Não divulgar o produto como “100% garantido” sem essa validação operacional.

### Pagamentos desactivados

A definição de produção `payments_enabled` está em `false`. Os endpoints antigos `pagar-create-payment` e `pagar-webhook` foram substituídos por respostas de serviço desactivado (`HTTP 410`) e não iniciam nem processam pagamentos. Os registos e tabelas históricos de pagamentos permanecem na base de dados por compatibilidade e auditoria; isso não significa que exista um fluxo de pagamento activo. A plataforma deve continuar a encaminhar a negociação e o pagamento directamente entre as partes, fora do MOZ SALÕES.

## Base de dados e migrações

- Project ref de produção: `wxwbxvvjsgmsrukdfmzq`.
- Configuração local: [supabase/config.toml](./supabase/config.toml).
- Migrações executáveis: [supabase/migrations](./supabase/migrations/).
- Notas de recuperação e proveniência: [supabase/recovery/README.md](./supabase/recovery/README.md).

Nunca inventar ou reconstruir SQL histórico para preencher lacunas. Não executar novamente migrações já aplicadas nem usar `migration repair` para ocultar diferenças. Alterações de esquema devem passar pela instalação limpa e pela verificação do histórico remoto.

## Verificações automatizadas

- `.github/workflows/playwright.yml`: testes browser em Chromium desktop e mobile.
- `.github/workflows/codeql.yml`: análise estática de segurança.
- `.github/workflows/repository-safety.yml`: referências de produção, sintaxe, PWA e guardrails.
- `.github/workflows/supabase-fresh-install.yml`: aplicação ordenada das migrações numa base local limpa.
- `.github/workflows/supabase-migrations.yml`: validação e aplicação controlada de migrações pendentes em produção.
- `.github/workflows/published-site-smoke.yml`: verificação das rotas e recursos do site publicado.

Segredos como `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_URL`, chaves secretas e credenciais de provedores devem permanecer apenas nos GitHub Actions Secrets ou no cofre de segredos correspondente. Nunca os colocar no frontend, no repositório ou no chat.

## Princípios de publicação

1. Não anunciar funcionalidades que não tenham sido testadas.
2. Não activar pagamentos, carteiras ou levantamentos.
3. Não introduzir dependências ou serviços pagos sem aprovação explícita e prova de que continuam gratuitos.
4. Proteger dados dos clientes, proprietários e parceiros com RLS e validação no servidor.
5. Reduzir transferências repetidas de imagens e consultas desnecessárias para proteger os limites do plano gratuito.
6. Não publicar métricas, parcerias ou resultados sem evidência.
