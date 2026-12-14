# MOZ SALÕES — Fundação da rede social profissional

**Estado:** proposta técnica inicial, isolada numa branch; não publicada e sem alterações à produção.

## Objectivo

Evoluir a aplicação PWA dedicada do MOZ SALÕES para uma rede social profissional do sector da beleza em Moçambique, mantendo o site público como porta de descoberta/SEO e preservando marcações, gestão profissional e ferramentas existentes.

A experiência social deve ser nativa no comportamento (feed, perfis, seguir, publicar, interagir e descobrir), não uma cópia visual do Facebook/Instagram. A identidade, os fluxos e os dados devem continuar próprios do MOZ SALÕES.

## Auditoria da implementação actual (branch main consultada em 14/12/2026)

- O repositório oficial é `MOZ-SALOES/MOZ-SALOES`; branch principal `main`.
- A aplicação dedicada já existe em `app.html`, com manifesto próprio `app.webmanifest`, modo `standalone`, shell `app-shell.js`/`app-shell.css` e navegação inferior.
- A aplicação actual tem áreas de Início, Descobrir, Marcações, Avisos, Ferramentas e Conta. O Início é sobretudo um painel de actividade e gestão.
- `app-shell.js` já guarda localmente directório e serviços por cinco minutos e usa dados existentes para marcações e notificações.
- `sw.js` já tem cache local limitada a 250 fotografias públicas do bucket `salon-images`; não intercepta API, autenticação ou uploads.
- O site público `index.html` mantém a experiência e metadados próprios, separados da aplicação.
- A PR #120 foi integrada e modernizou a aplicação dedicada sem redesenhar o site público.
- As PRs #133, #134 e #135 foram integradas e já tratam optimização e cache de imagens; a nova experiência não deve duplicar esses mecanismos.
- A PR #73, ainda aberta na consulta, propõe publicações de salões e MOZ MERCADO, mas não deve ser assumida como integrada em `main` nem como prova de que o esquema correspondente está activo na produção. A PR #130 também está aberta e propõe uma evolução do mercado. Ambas precisam de reconciliação antes de qualquer dependência.
- Na aplicação actual não foi encontrado um feed social transversal com seguir, gostos, comentários, stories ou mensagens entre membros. Não apresentar estas funções como existentes.

## Princípios de arquitectura

1. **PWA primeiro:** melhorar a aplicação instalada existente; não criar uma segunda aplicação, um novo domínio nem uma APK nativa paga. O mesmo `app.html` deve continuar acessível no navegador.
2. **Site e aplicação distintos:** o site continua indexável e orientado à descoberta pública; a aplicação passa a ser o espaço social autenticado. Perfis públicos e publicações públicas podem ter URLs indexáveis próprias quando estiverem prontos.
3. **Reutilizar antes de criar:** auditar tabelas, políticas, buckets, PRs e migrações existentes. Não criar tabelas ou subsistemas duplicados.
4. **Produção intocada durante a fundação:** nenhuma migração, política, função, configuração, registo ou segredo Supabase será alterado por esta fase.
5. **Sem dependências pagas:** não adicionar serviços de chat, analytics, vídeo, push ou IA pagos. Funcionalidades opcionais não podem bloquear a experiência base.
6. **Mobile-first e acessível:** navegação inferior, áreas de toque adequadas, ecrãs pequenos (320 px), estados de carregamento/erro/offline e respeito por redução de movimento.
7. **Sem falsa actividade:** não criar gostos, seguidores, comentários, histórias, mensagens ou métricas fictícias para preencher o feed.

## Produto proposto

### Navegação principal da aplicação

- **Início:** feed social como ecrã inicial, com publicação rápida e conteúdo relevante.
- **Descobrir:** pesquisa de salões, profissionais, serviços, tendências e conteúdos públicos.
- **Publicar (+):** criar publicação de texto/fotografia, com pré-visualização, compressão local e confirmação antes do envio.
- **Actividade:** gostos, comentários, novos seguidores, respostas e avisos de marcações num centro único, sem contagens intrusivas.
- **Perfil:** identidade, biografia, localização, especialidades, publicações e ligações comerciais. A gestão do salão e as ferramentas profissionais mantêm-se acessíveis sem duplicar formulários.

### Formatos sociais por etapas

- **Publicações:** primeiro formato a implementar; texto e uma imagem optimizada, com autor, data, legenda e ligação ao perfil.
- **Seguir:** seguir/deixar de seguir profissionais e salões; feed cronológico por contas seguidas, com alternativa Descobrir.
- **Gostos e comentários:** interacção explícita, paginação, limites de texto, moderação e RLS por utilizador.
- **Stories:** fase posterior, com expiração lógica e armazenamento de imagens optimizadas; sem vídeo automático na primeira versão.
- **Mensagens privadas:** fase posterior e separada, depois de desenhar bloqueio, denúncia, controlo de pedidos, privacidade, RLS e custo do Realtime. Não fazer polling contínuo.
- **Vídeo e directos:** fora do primeiro lançamento; não são compatíveis com a actual prioridade de egress e quota.

### Identidade e utilidade profissional

- Perfis pessoais e profissionais sem duplicar o perfil de salão existente.
- O proprietário pode associar a conta ao salão/profissional autorizado.
- Publicações podem divulgar trabalhos, vagas, promoções e produtos, mas cada fluxo especializado continua a usar o módulo próprio (MOZ EMPREGO, MOZ DIVULGA, MOZ MERCADO, marcações).
- Um conteúdo patrocinado deve ser identificado e nunca misturado com recomendações orgânicas.

## Plano de implementação com controlo de custos

### Fase 0 — reconciliação (obrigatória)
- Confirmar estado e diffs das PRs sociais/mercado abertas e identificar quais os esquemas realmente aplicados em produção.
- Rever as tabelas existentes e RLS no projecto de produção correcto, apenas em leitura.
- Escolher um modelo canónico de autor (perfil/conta e associação ao salão) sem expor identificadores privados.
- Fechar o contrato de dados do feed e as regras de moderação antes de escrever queries.

### Fase 1 — experiência social PWA (primeiro incremento)
- Transformar o ecrã Início da aplicação em feed visual, mantendo Marcações, Avisos, Descobrir e ferramentas.
- Construir estados vazios úteis, cartões de publicação e perfis de autor.
- Se existir uma fonte de publicações já validada e autorizada, reutilizá-la; caso contrário, manter o feed informativo sem fingir que existem publicações.
- Não adicionar novas queries de polling, subscrições Realtime, migrações ou uploads até o contrato de dados estar aprovado.

### Fase 2 — interacções mínimas
- Implementar publicar/seguir/gostar/comentar apenas após confirmar esquema, RLS, índices e limites de armazenamento.
- Operações por acção do utilizador; feed com cursor/paginação e selecção mínima de colunas.
- Não carregar comentários nem fotografias originais na listagem; carregar sob pedido.
- Upload com compressão local, dimensões máximas, formato WebP quando suportado, tamanho controlado e cache de URLs imutáveis. Preservar os originais já existentes.

### Fase 3 — stories e mensagens
- Só avançar após medir tráfego real e validar segurança, moderação, retenção e custo.
- Stories com expiração e carregamento apenas quando o utilizador abre a faixa.
- Mensagens sem polling permanente; Realtime apenas no chat activo e com fallback controlado.

## Orçamento de rede e armazenamento

- Feed inicial: no máximo 6 publicações por página; carregar mais apenas por acção/scroll próximo do fim.
- Não pré-carregar páginas seguintes, stories, vídeos ou galerias completas.
- Imagens: miniaturas para feed; imagem maior só ao abrir; lazy loading; reutilizar cache local existente.
- Queries: cursor estável, filtros no servidor, campos explícitos e índices validados; evitar `select('*')` no feed.
- Cache: aproveitar o service worker existente sem alargar a cache indiscriminadamente nem interceptar endpoints privados.
- Actualização: sem polling de feed; actualizar ao abrir/voltar à aplicação ou por acção manual. Realtime só se o custo/necessidade forem comprovados.
- Medição: registar e comparar bytes/consultas por sessão em ambiente de teste; não declarar que a quota está garantida sem métricas reais.
- Limites operacionais: preservar a quota gratuita e suspender funcionalidades pesadas antes de degradar a ligação de produção.

## Segurança, moderação e privacidade

- RLS obrigatória em cada nova entidade; utilizador só altera o próprio conteúdo e interacções.
- Não expor e-mails, telefones privados, IDs internos, tokens ou dados de moderação no feed.
- Denúncia, bloqueio e remoção/moderação têm de estar definidos antes de abrir interacções públicas.
- Sanitizar texto e nunca inserir conteúdo de utilizadores como HTML.
- Restringir tipo/tamanho de ficheiros e validar propriedade no servidor.
- Nenhum segredo, service_role ou token Meta no frontend.
- Conteúdo público só deve ser indexado se o autor o tornou público e a página respeitar as regras de privacidade.

## Critérios de aceitação antes de qualquer publicação

- Playwright Desktop e Mobile, incluindo 320 px, Android viewport, autenticação, feed vazio/com conteúdo, publicar e navegar.
- Testes de regressão para marcações, notificações, pesquisa, gestão de salão e aplicação offline.
- Verificação RLS com utilizadores diferentes e sessão anónima.
- CodeQL e Repository Safety aprovados.
- Comparação de pedidos de rede e tamanho transferido antes/depois.
- Nenhuma migration ou deploy de Supabase sem revisão separada e aprovação explícita.
- Nenhuma alteração directa a `main`; integração apenas por PR revista e aprovada.

## Decisão de produto

A direcção recomendada é **rede social profissional da beleza**, não uma cópia genérica do Facebook. O feed, perfis e descoberta criam comunidade; as marcações, emprego, mercado e ferramentas convertem essa comunidade em trabalho e crescimento. A aplicação PWA existente é a base; o site público permanece como porta aberta e indexável.
