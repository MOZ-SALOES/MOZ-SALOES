# MOZ SALÕES — Roteiro de produto da rede social

**Estado:** especificação de produto e segurança para implementação faseada. Não altera a base de dados nem a configuração de produção.

## Visão

Construir a rede social profissional da beleza com identidade própria: uma comunidade onde clientes descobrem inspiração e serviços; profissionais mostram competências e conseguem clientes; salões fortalecem marcas e equipas; marcas e fornecedores encontram o sector; e a comunidade transforma visibilidade em trabalho.

O produto deve ser útil mesmo com poucos utilizadores, funcionar bem em Android e ligações lentas, e crescer sem depender de serviços pagos.

## O que a auditoria confirmou

- A aplicação PWA e a autenticação por email/palavra-passe já existem.
- O registo actual cria uma conta de cliente por omissão; o trigger `handle_new_user` cria o registo em `public.profiles`.
- `public.profiles` tem actualmente apenas nome, email, telefone e papel de sistema (`customer`, `owner`, `admin`). Não tem nome de utilizador público, biografia, avatar, país, cidade, especialidades ou preferências de privacidade.
- A tabela `profiles` tem RLS que permite leitura do próprio perfil ou do administrador, não leitura pública. O email não deve ser exposto para tornar um perfil social público.
- A tabela `salon_posts` está vazia na produção consultada e só permite publicação por proprietários de salões activos; a política exige que o ficheiro pertença ao caminho do proprietário e do salão.
- A PR #136 implementa a primeira base do feed e publicação por salão activo. Não implementa ainda perfis sociais, seguir, gostos, comentários, mensagens ou stories.
- O registo genérico já é possível, mas não existe ainda onboarding social com escolha de identidade e perfil público.

## Princípios obrigatórios

1. Uma pessoa pode criar uma conta sem registar um salão.
2. O tipo de perfil escolhido no onboarding é uma classificação de apresentação, não uma autorização de segurança.
3. Nunca usar `user_metadata` editável pelo utilizador para decidir permissões ou propriedade.
4. Manter emails, telefones privados, IDs internos e dados de moderação fora das páginas públicas.
5. Nenhuma publicação, reacção, seguidor ou métrica fictícia para simular popularidade.
6. Não instalar dependências ou serviços pagos para chat, vídeo, analytics, notificações ou IA.
7. Sem Realtime ou polling permanente para o feed; carregar por página e por acção.
8. Não alterar produção, aplicar migrações ou publicar sem revisão e aprovação explícitas.
9. Cada nova entidade exposta no Data API terá RLS, políticas mínimas, índices justificados e testes com utilizadores diferentes.
10. Site público e PWA são duas portas da mesma rede social: partilham autenticação, perfis, publicações e interacções, mas mantêm interfaces adequadas ao contexto. O site oferece descoberta, páginas públicas, SEO e participação no navegador; a PWA oferece experiência instalada, atalhos e notificações quando disponíveis. Não duplicar tabelas, feed, pedidos ou uploads entre os dois.

## Experiência social partilhada no site e na aplicação

O site não deve ser apenas uma montra que encaminha toda a participação para a PWA. Deve permitir descobrir e usar as funcionalidades sociais essenciais directamente no navegador, incluindo em telemóveis, sem exigir instalação.

### Capacidades partilhadas
- Uma conta Supabase Auth e um único perfil social por pessoa.
- As mesmas publicações, reacções, comentários, seguidores e regras de privacidade.
- Criar e editar perfil, publicar, seguir, gostar, comentar, guardar e denunciar através de interfaces web responsivas.
- URLs públicas para perfis e publicações, com metadados sociais e indexação apenas do conteúdo público.
- A PWA pode oferecer notificações push e atalhos instalados, mas não uma base de dados ou feed paralelo.

### Limites para proteger a quota
- Uma consulta paginada por abertura do feed; seis itens iniciais e carregar mais apenas por acção.
- Cache partilhada por conteúdo público com validade curta e tamanho máximo; dados privados nunca entram nessa cache.
- Sem polling, sem Realtime para o feed e sem consultas por cartão.
- Imagens optimizadas no dispositivo, miniaturas para listagens e originais apenas na página de detalhe quando necessário.
- Interacções optimistas apenas quando a operação pode ser revertida com segurança; contagens confirmadas pelo servidor.
- O site e a PWA não devem carregar o mesmo feed em paralelo nem fazer refresh automático ao alternar entre separadores.
- Métricas de tráfego e tamanho de respostas devem ser verificadas antes de activar cada funcionalidade.

### Ordem para o site
1. Entrada, registo e perfil público responsivo.
2. Feed público e publicação autorizada, com perfil de cliente/profissional sem salão.
3. Seguir, gostar, comentários e guardados.
4. Pesquisa e descoberta nacional/internacional, com localização e filtros paginados.
5. Denúncias, bloqueios e moderação antes de abrir a participação a grande escala.

A mesma funcionalidade só é considerada entregue quando funciona no site e na PWA, usa as mesmas regras RLS e passa testes desktop, mobile e de utilização com contas diferentes.

## Experiência de inscrição e primeiros passos

### Tipos de participação

- **Cliente / membro:** descobrir, guardar favoritos, seguir profissionais, comentar e marcar atendimentos.
- **Profissional independente:** criar perfil profissional, indicar especialidades e área de atendimento, publicar portefólio e receber pedidos.
- **Salão / negócio:** associar-se a um salão existente ou submeter um novo para validação, publicar trabalhos e gerir presença comercial.
- **Marca / fornecedor / parceiro:** apresentar a marca e catálogo/serviços após validação adequada.

A selecção inicial não concede automaticamente privilégios. A conta é autenticada por Supabase Auth; a associação a salão, profissional ou marca passa por fluxo próprio e estado de validação.

### Fluxo de entrada

1. Criar conta com nome, email e palavra-passe forte; confirmar email quando exigido pela configuração Auth.
2. Escolher o tipo de participação e país; Moçambique é o valor inicial, mas não exclusivo.
3. Escolher nome de utilizador único e preencher fotografia, biografia curta, localização e especialidades opcionais.
4. Definir se o perfil é público ou privado, quando aplicável.
5. Mostrar um percurso de boas-vindas simples: seguir alguns perfis, explorar categorias ou publicar a primeira apresentação.
6. Permitir saltar etapas não essenciais e completar o perfil depois.
7. Nunca obrigar o utilizador a criar um salão para navegar ou participar como cliente.

### Recuperação e protecção da conta

- Manter recuperação de palavra-passe e confirmação de email.
- Mensagens de erro claras, sem revelar se um email está registado.
- Limites de tentativas e protecção contra abuso devem ser validados na configuração Auth, sem inventar mecanismos só no frontend.
- Rever a opção de protecção contra palavras-passe comprometidas na Supabase Auth; a auditoria encontrou-a desactivada. É uma recomendação de segurança para revisão separada, não uma alteração aplicada.

## Modelo de dados proposto — sujeito a revisão antes de migração

Não alargar a tabela privada `profiles` para servir directamente como página pública. Manter a identidade de autenticação separada da apresentação pública.

### Perfil público

Uma entidade dedicada de perfil social, ligada um-para-um a `auth.users.id`, com campos mínimos:
- `user_id` (chave e proprietário);
- `username` (único, normalizado);
- `display_name`;
- `bio` curta;
- `avatar_path` e opcionalmente `cover_path`;
- `country_code`, `region`, `city`;
- `account_type` (cliente, profissional, salão, marca);
- `visibility` (público/privado);
- `created_at`, `updated_at`.

Não copiar email ou telefone para esta entidade. Contactos comerciais devem ser campos explicitamente públicos e controlados pelo proprietário, ou ligações para os módulos comerciais existentes.

### Ligações sociais

- Relação de seguidores com par único seguidor/seguido, sem auto-seguimento.
- Gostos de publicação com par único utilizador/publicação.
- Comentários com autor, publicação, texto limitado, datas e estado de moderação.
- Guardados privados do próprio utilizador.
- Denúncias e bloqueios, com acesso restrito ao autor e à equipa autorizada.

### Publicações

A publicação social deve evoluir sem quebrar a galeria de salão já existente. Antes de permitir publicações de qualquer membro, definir autor universal (perfil social) e associação opcional a salão. Não converter o `salon_id` actual em campo opcional sem analisar todas as queries, políticas, galeria e integrações que dependem dele.

### Segurança de dados

- Leitura pública apenas dos campos públicos de perfis com visibilidade pública.
- Actualização do perfil apenas pelo proprietário; username validado contra duplicados e regras de formato.
- Seguir, gostar, comentar e guardar apenas em nome do utilizador autenticado.
- Comentários e publicações podem ser removidos pelo autor e moderados pela equipa autorizada.
- Bloqueio deve impedir interacções e esconder conteúdo conforme a regra definida.
- RLS de cada tabela deve testar anon, utilizador A, utilizador B e administrador.
- Se for criada uma view pública, usar `security_invoker = true` quando suportado e verificar cuidadosamente as permissões; nunca expor a tabela privada `profiles` directamente.

## Funcionalidades e ordem de entrega

### Etapa 1 — identidade social e onboarding
- Registo com escolha de tipo de participação.
- Perfil público com username, avatar, biografia e localização.
- Edição do próprio perfil e pré-visualização pública.
- Associação segura a salão existente ou pedido de validação.
- Pesquisa básica de membros por username e nome público.

**Aceitação:** conta de cliente sem salão consegue entrar, completar perfil, descobrir e seguir o fluxo de boas-vindas; dados privados não aparecem em chamadas públicas.

### Etapa 2 — interacção essencial
- Seguir/deixar de seguir.
- Gostar/retirar gosto.
- Comentários e respostas simples (sem árvore complexa inicialmente).
- Guardar publicação em privado.
- Feed cronológico: contas seguidas e Descobrir.
- Contagens reais, sem carregar listas completas de seguidores ou comentários na primeira página.

**Aceitação:** duplicados impedidos por constraints; utilizador não consegue reagir em nome de outro; paginação estável; RLS validada com contas distintas.

### Etapa 3 — descoberta e crescimento
- Pesquisa por profissionais, salões, especialidades, província/cidade/país.
- Categorias e hashtags moderadas.
- Perfis recomendados por região e especialidade usando consultas simples e transparentes.
- Partilha externa com cartões Open Graph para perfis e publicações públicas.
- Páginas públicas indexáveis no site, sem indexar perfis privados.

**Aceitação:** pesquisa paginada, sem consultas repetidas por cartão; páginas públicas com canonical e metadados; idioma e país apresentados correctamente.

### Etapa 4 — ferramentas de comunidade e confiança
- Denunciar publicação, comentário ou perfil.
- Bloquear/desbloquear utilizadores.
- Moderação administrativa com histórico de acções.
- Controlos de privacidade e remoção de conteúdo.
- Regras claras contra spam, assédio, fraude, conteúdo íntimo não consentido e falsas ofertas.

**Aceitação:** qualquer conteúdo público tem caminho de denúncia; bloqueio tem efeito real no feed e nas interacções; moderação não depende de esconder botões no frontend.

### Etapa 5 — funcionalidades avançadas, condicionadas a capacidade
- Stories apenas quando retenção, expiração, armazenamento e limpeza estiverem resolvidos.
- Mensagens privadas apenas com pedidos, bloqueio, denúncia, limites e Realtime restrito ao chat aberto.
- Vídeo, directos, chamadas e recomendações algorítmicas pesadas ficam fora do plano inicial, devido ao custo de armazenamento, egress e moderação.

## Como a rede ajuda a gerar trabalho

- Botão de marcação ligado ao fluxo de marcações já existente.
- Portefólio ligado ao perfil profissional/salão, sem duplicar a galeria.
- Publicações de vagas ligadas ao MOZ EMPREGO.
- Produtos e fornecedores ligados ao MOZ MERCADO.
- Promoções ligadas ao MOZ DIVULGA.
- Partilha de páginas públicas por WhatsApp, Facebook, Instagram e outras opções nativas do dispositivo.
- Identificação clara de conteúdo patrocinado quando existir; sem misturar publicidade com resultados orgânicos.

## Alcance nacional e internacional

- País e localização estruturados, sem assumir que todos os membros estão em Moçambique.
- Português como idioma inicial; preparar interface para inglês e francês sem traduzir automaticamente conteúdo do utilizador.
- Moeda e preços contextualizados por país; não converter valores silenciosamente.
- Perfis e publicações públicas partilháveis e com metadados sociais.
- Descoberta nacional por província/cidade e internacional por país/cidade.
- Não prometer alcance ou crescimento garantido: medir adesão real, retenção, publicações e conversões.

## Desempenho e limites gratuitos

- Feed inicial pequeno (6 itens), cursor estável e carregar mais apenas por pedido.
- Seleccionar colunas explícitas; nunca `select('*')` no feed.
- Não carregar comentários, seguidores ou imagens em tamanho original na listagem.
- Compressão no dispositivo antes do upload; imagens WebP quando suportadas, com fallback validado.
- Cache local com validade e tamanho limitados; não guardar dados privados em cache pública.
- Sem polling do feed e sem pré-carregamento de páginas futuras.
- Reutilizar as optimizações das PRs #133, #134 e #135; medir tráfego antes/depois.
- Suspender funcionalidades pesadas se ameaçarem a quota; a prioridade é manter a aplicação e a base de dados disponíveis.

## Testes e lançamento

Cada etapa deve ter:
- Playwright Desktop e Mobile, incluindo 320 px e Android;
- testes de autenticação, confirmação, recuperação, estados offline e erros;
- testes RLS com sessão anónima e duas contas diferentes;
- testes de abuso: duplicados, spam, limites de texto, ficheiros inválidos e permissões;
- CodeQL, Repository Safety e revisão de alertas;
- medição de consultas, bytes transferidos e tamanho de imagens;
- revisão manual dos fluxos críticos.

**Regra de lançamento:** só considerar uma etapa pronta quando os testes relevantes passam e os alertas de segurança estão resolvidos ou formalmente justificados. Nenhuma integração em `main`, alteração da Supabase de produção ou publicação automática está autorizada por este documento.
