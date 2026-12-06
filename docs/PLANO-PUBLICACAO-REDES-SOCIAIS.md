# Publicação integrada do MOZ SALÕES nas redes sociais

## Objectivo

Permitir que cada proprietário/profissional crie um conteúdo uma única vez no site ou na aplicação MOZ SALÕES e escolha, de forma explícita, em que destinos o pretende publicar: MOZ SALÕES, Facebook Page, Instagram profissional e partilha assistida para Estado do WhatsApp.

A mesma publicação deve poder ser iniciada no site ou na aplicação e aparecer no mesmo histórico do proprietário. Não se deve duplicar o conteúdo nem misturar contas de proprietários diferentes.

## Limites reais das plataformas

- Facebook: publicação automática em Páginas administradas pelo utilizador, usando Meta Graph API, Page Access Token e permissões aprovadas. Não prometer publicação automática em perfis pessoais.
- Instagram: publicação automática apenas em contas profissionais elegíveis (Business/Creator, conforme o fluxo/API escolhido). O MVP deve começar por Feed de foto/vídeo. Stories têm restrições próprias; a documentação Meta consultada indica disponibilidade de publicação de Stories apenas para contas Business no fluxo Facebook Login.
- WhatsApp: a WhatsApp Business Platform disponibiliza APIs de mensagens, não uma API oficial de publicação de Estados. Para Estado, disponibilizar partilha assistida do ficheiro/texto através do menu nativo do dispositivo; o utilizador confirma a publicação no WhatsApp.
- Cada utilizador deve autorizar individualmente as contas que liga. Nunca pedir palavras-passe de redes sociais nem recolher tokens no browser.

## Experiência pretendida

1. O proprietário abre “Publicar” no site ou na aplicação.
2. Escolhe o salão/profissional associado (validado contra os salões que realmente possui).
3. Cria texto, imagem/vídeo, link, hashtags e chamada para acção.
4. Vê pré-visualizações adaptadas a cada rede e avisos de formato.
5. Selecciona destinos individualmente: MOZ SALÕES, Facebook Page, Instagram e “Preparar para Estado do WhatsApp”.
6. Escolhe “Publicar agora” (agendamento fica para uma fase posterior).
7. Recebe estado independente por destino: publicado, pendente de confirmação, falhou ou requer reconexão. Uma falha no Instagram não deve desfazer uma publicação já feita no Facebook.
8. O histórico mostra o permalink/resultado de cada rede, sem expor tokens.

## Arquitectura proposta

### Conteúdo e publicação
- Uma entidade de conteúdo partilhada pelo site e pela aplicação, com autor, salão, texto, media, estado, timestamps e visibilidade.
- Registos de publicação por destino, cada um com estado, tentativa, código de erro normalizado, identificador remoto e permalink.
- Chave de idempotência por conteúdo/destino para impedir duplicações em reenvios e retries.
- Fila de publicação processada no servidor; o browser nunca chama directamente a Graph API com tokens.
- Publicação interna MOZ SALÕES e publicação externa são operações separadas, com resultados independentes.

### Ligações sociais
- Ligações pertencem ao utilizador autenticado, não ao salão globalmente.
- Guardar provider, identificador externo, nome visível, permissões concedidas, expiração e estado da ligação.
- Tokens OAuth cifrados no servidor e inacessíveis por consultas directas do cliente.
- OAuth com state aleatório, validação de callback, verificação de ownership/permissões e revogação/desligação.
- Um utilizador pode ligar mais de uma Página/conta, mas só pode publicar nos destinos que administra e selecciona.

### Segurança e privacidade
- Segredos Meta apenas em Supabase Edge Function Secrets; nunca em HTML, JavaScript público, GitHub ou mensagens.
- RLS por proprietário em conteúdos, ligações e histórico; políticas de escrita também verificam que o salão pertence ao utilizador.
- Tokens não devem ser devolvidos em respostas JSON, logs, erros ou analytics.
- Registar auditoria mínima (quem iniciou, destino, resultado e timestamps), sem guardar passwords nem payloads sensíveis desnecessários.
- Permitir desligar uma rede, apagar credenciais e apagar conteúdo interno; explicar que apagar no MOZ SALÕES não apaga automaticamente posts já publicados nas redes.
- Consentimento explícito por publicação; nunca publicar automaticamente só porque uma conta foi ligada.

## Fases de entrega

### Fase 0 — Preparação Meta
- Criar/configurar Meta App e produtos de Login/Instagram.
- Definir domínios e callback URLs oficiais.
- Configurar Business Verification e App Review para permissões necessárias a utilizadores externos.
- Confirmar quem administra a Página Facebook e a conta Instagram profissional.
- Guardar App ID/Secret exclusivamente como secrets do backend.

### Fase 1 — Base segura e publicação no MOZ SALÕES
- Definir schema e RLS para conteúdos, ligações e jobs.
- Criar serviço de publicação e histórico.
- Criar compositor comum para site e aplicação.
- Validar ownership, isolamento entre contas, upload e previews.

### Fase 2 — Facebook Pages e Instagram
- OAuth individual e listagem de destinos elegíveis.
- Publicação de texto/imagem/vídeo conforme capacidades da API e formato.
- Tratar expiração de token, permissões removidas, limites, falhas parciais e retries idempotentes.
- Validar com contas de teste antes de pedir App Review/Advanced Access.

### Fase 3 — WhatsApp Status e agendamento
- Partilha assistida via Web Share API com ficheiros quando o dispositivo/navegador suportar; fallback de copiar texto/transferir media/abrir WhatsApp.
- Não afirmar que o Estado foi publicado até o utilizador confirmar na aplicação WhatsApp.
- Agendamento só depois de a publicação imediata, fila e retries estarem estáveis.

## Critérios de aceitação

- O mesmo conteúdo criado no site aparece no histórico da aplicação e vice-versa.
- Nenhum proprietário consegue ver, editar ou publicar usando as ligações sociais de outro.
- Tokens não aparecem no browser, respostas públicas, logs ou repositório.
- O utilizador escolhe explicitamente cada destino antes de publicar.
- Resultados são independentes por plataforma; falha parcial não duplica destinos já publicados.
- A aplicação continua a funcionar quando as integrações externas estão desligadas ou indisponíveis.
- A partilha WhatsApp é identificada como assistida, nunca como publicação automática.
- Testes E2E cobrem OAuth callback, cancelamento, permissões insuficientes, token expirado, retries, falha parcial, isolamento de contas e partilha móvel.
- Nenhuma migration é aplicada à produção e nenhum segredo é configurado até revisão e autorização.

## Dependências ainda necessárias

- Meta App ID e App Secret configurados directamente nos secrets do Supabase (não partilhar no chat).
- Domínios/callbacks autorizados e revisão de permissões Meta.
- Decisão final sobre o primeiro conjunto de formatos (recomendação: imagem + legenda para Facebook Page e Instagram Feed).
- Dispositivos Android/iPhone para validar a partilha assistida de Estados do WhatsApp.

## Estúdio de imagens com inteligência artificial

### Objectivo
Integrar no MOZ DIVULGA um estúdio de criação de imagens originais para campanhas de beleza. O estúdio deve funcionar no site e na aplicação através do mesmo serviço e da mesma biblioteca de conteúdos.

### Experiência
- O profissional descreve a imagem pretendida e escolhe categoria (cabelo/tranças, barbearia, unhas, maquilhagem, estética, cuidados, promoção ou imagem institucional).
- Escolhe formato e destino: cartaz vertical, publicação quadrada, feed vertical, story ou imagem de capa.
- Pode definir ambiente, paleta, iluminação, enquadramento, estilo fotográfico e texto a reservar na composição.
- A imagem gerada aparece numa pré-visualização; o utilizador pode gerar variações, seleccionar, recortar, adicionar texto/identidade visual e só depois guardar ou publicar.
- O sistema deve distinguir claramente fotografia gerada por IA de fotografia real de um salão, cliente ou profissional. Não apresentar modelos gerados como clientes reais, resultados reais ou testemunhos.
- Não inserir automaticamente logótipos de marcas, rostos de pessoas reais ou elementos que sugiram certificações e resultados não comprovados.
- Guardar prompt, modelo/provedor, data, utilizador, salão associado e origem da imagem para rastreabilidade; não guardar dados pessoais desnecessários.

### Arquitectura do serviço
- Criar uma interface de provedor independente (adapter) no backend, para permitir trocar ou adicionar fornecedores sem alterar o compositor MOZ DIVULGA.
- O browser envia apenas pedido validado e preferências; a chamada ao fornecedor é feita numa Edge Function/backend, nunca com chave de API no HTML/JavaScript.
- Guardar os ficheiros no bucket apropriado com caminhos por utilizador/salão, políticas de acesso e limites de tamanho/formato; gerar URLs temporárias assinadas quando um destino externo precisar de obter a imagem.
- Estados por tarefa: queued, generating, ready, failed, cancelled. Guardar erro normalizado sem segredos nem prompt sensível nos logs.
- Implementar limites de utilização configuráveis por conta e protecção contra abuso, repetição acidental, custos inesperados e pedidos simultâneos excessivos.
- Permitir apagar imagens e tarefas; apagar a imagem interna não apaga publicações já feitas em plataformas externas.
- Validar conteúdos de entrada/saída, direitos de utilização, segurança de menores, conteúdo sexual, imagens enganosas e pedidos que imitem pessoas reais sem autorização.
- A geração depende de um fornecedor/API com preço, limites e termos próprios. Não prometer geração ilimitada ou gratuita enquanto não existir um fornecedor e financiamento que o suportem. Manter o estúdio funcional para edição e upload manual se o serviço de IA estiver indisponível.

### Critérios de aceitação da IA
- Nenhuma chave do fornecedor aparece no cliente, bundle, repositório, logs ou respostas.
- O utilizador sabe quando uma imagem é gerada por IA.
- A imagem só é publicada depois de confirmação explícita e pré-visualização.
- Repetir uma acção não cria cobranças/tarefas duplicadas quando existir uma chave de idempotência.
- Falhas, limites atingidos e indisponibilidade do fornecedor apresentam mensagens claras e não bloqueiam o restante MOZ DIVULGA.
- Testes cobrem validação, autorização, isolamento entre utilizadores, limites, cancelamento, falhas do fornecedor, upload, remoção e exportação.

## Sincronização do site com a aplicação dedicada

### Princípio
O site e a aplicação são duas interfaces do mesmo ecossistema, não duas ferramentas independentes. Ambos devem consumir os mesmos serviços e dados autorizados no backend. A aplicação mantém navegação e experiência próprias para telemóvel.

### Conteúdo e estado partilhados
- Um único registo de conteúdo por publicação, com autor, salão, texto, anexos, metadados de formato e datas.
- A mesma biblioteca de imagens geradas/enviadas deve estar acessível nas duas interfaces segundo as permissões do utilizador.
- O histórico de publicação, ligações Meta, tarefas de geração e resultados por destino devem ser idênticos no site e na aplicação.
- Alterações a rascunhos devem ser sincronizadas com controlo de versão/updated_at para evitar que uma edição antiga sobrescreva uma mais recente.
- A fila offline da aplicação pode guardar rascunhos e acções pendentes, mas não deve afirmar que uma publicação externa foi concluída sem confirmação do servidor.
- Ao recuperar ligação, reconciliar operações por idempotency key; nunca repetir uma publicação que já tenha sucesso confirmado.

### Experiência na aplicação
- Adicionar entrada MOZ DIVULGA na área de ferramentas profissionais e um fluxo mobile-first para criar, gerar, editar, pré-visualizar e publicar.
- Utilizar os mesmos componentes de domínio/contratos da web sempre que possível, mas manter navegação, acessibilidade, safe areas, teclado, partilha nativa e tratamento offline próprios.
- Permitir iniciar no telemóvel e continuar no site, e vice-versa, com rascunhos e histórico comuns.
- A aplicação continua a funcionar para marcações, directório e notificações quando Meta ou o fornecedor de IA estiverem indisponíveis.

### Critérios de aceitação de sincronização
- Criar/editar um rascunho no site e encontrá-lo na aplicação, e vice-versa.
- Ver a mesma biblioteca, estado das tarefas de IA e histórico de publicação em ambos.
- Testar duas sessões/dispositivos, perda e recuperação de rede, conflito de edição, repetição de pedidos e logout.
- RLS e validações no backend impedem acesso cruzado entre proprietários.
- A aplicação não depende de abrir a página web dentro de iframe e não expõe segredos.

## Sequência de implementação recomendada

1. Base MOZ DIVULGA: PR #57 integrada na `main` no commit `243110b`; os controlos de segurança, CodeQL, Playwright e geração de páginas SEO passaram após a integração.
2. Criar contratos comuns de conteúdo, media, geração, ligações sociais, destinos e histórico; rever o modelo de dados/RLS antes de qualquer migration.
3. Implementar o estúdio de IA com adapter de fornecedor e modo manual de fallback, inicialmente em ambiente de testes.
4. Implementar OAuth Meta e publicação de imagem + legenda para Facebook Pages e Instagram Feed, com contas de teste e estados independentes.
5. Integrar os mesmos serviços na aplicação dedicada, depois de reconciliar a PR #62 com a base validada.
6. Testar ponta a ponta no Android e iPhone, com contas de proprietário diferentes, tokens expirados, falhas parciais e modo offline.
7. Só depois de revisão, aprovação explícita e configuração segura, preparar migrações e activação em produção.

## Estado de implementação (06/12/2026)

- MOZ DIVULGA: integrado na `main`; o estúdio actual permite criação/edição e partilha assistida, mas não inclui ainda geração de imagens por IA nem publicação automática Meta.
- Publicação Facebook/Instagram: arquitectura documentada; fluxo OAuth, armazenamento de tokens e chamadas de publicação ainda não estão implementados nem aprovados pela Meta.
- Aplicação dedicada: a integração com os mesmos dados e histórico está planeada; a PR #62 continua dependente da reconciliação da PR #61 e não deve ser integrada enquanto estiver divergente da `main`.
- Notificações push: a implementação continua em revisão. A chave pública VAPID não está configurada no cliente de produção e a migration/Edge Functions ainda não foram activadas em produção.
- Nenhuma publicação externa ou geração paga é simulada como concluída. Cada destino terá estado próprio e a publicação exige confirmação explícita do utilizador.

## Dependências e decisões em aberto

- Ainda não foi confirmada uma Meta App própria do MOZ SALÕES. É necessário criar/configurar uma aplicação em Meta for Developers, definir os produtos e permissões, configurar callbacks e concluir revisão/Advanced Access quando exigidos.
- O App ID pode ser usado na configuração pública do fluxo OAuth; App Secret e tokens ficam exclusivamente nos secrets do backend. Não enviar App Secret, tokens ou códigos de autenticação pelo chat.
- Ainda não foi seleccionado um fornecedor de geração de imagens nem aprovado um orçamento/limite de utilização. A arquitectura deve aceitar mais de um fornecedor, mas a activação real exige credenciais e uma política de custos.
- A publicação automática não pode ser prometida para perfis pessoais do Facebook nem para contas pessoais do Instagram; respeitar os tipos de conta e capacidades efectivamente suportados pela Meta.
- O Estado do WhatsApp continua a ser partilha assistida, não publicação automática oficial.
- Nenhuma migration, secret, configuração de produção ou publicação no domínio oficial será alterada sem revisão e autorização explícita.


## Contrato técnico Meta e geração de imagens (actualizado em 06/12/2026)

### Facebook e Instagram
- Versão de referência consultada: Graph API v27.0. A versão deve ser configurável por variável de ambiente e revista antes de cada actualização.
- Facebook Pages: publicar com Page Access Token em `POST /{page-id}/feed` ou `/{page-id}/photos`; requer tarefa `CREATE_CONTENT` na Página e permissões `pages_manage_posts`, `pages_read_engagement` e `pages_show_list`.
- Instagram via Facebook Login: apenas contas profissionais Business/Creator ligadas a uma Página; permissões `instagram_basic` e `instagram_content_publish`, além das permissões de Página necessárias.
- Instagram Login é uma alternativa sem Página ligada, com permissões próprias `instagram_business_basic` e `instagram_business_content_publishing`; não misturar tokens, hosts ou scopes dos dois fluxos.
- Publicação de imagem no Instagram segue duas etapas: criar content container em `/{ig-user-id}/media`, depois publicar em `/{ig-user-id}/media_publish`. A Meta precisa de conseguir obter a imagem por HTTPS durante o processamento.
- O utilizador escolhe explicitamente Página e conta Instagram; ligação OAuth não autoriza publicação automática.
- OAuth usa `state` aleatório, hash guardado no servidor, validade curta e utilização única. Tokens de utilizador e Página são cifrados no backend; o browser nunca recebe tokens.
- A publicação é idempotente por campanha/destino. Um erro no Instagram não apaga uma publicação bem-sucedida no Facebook.
- Requer Meta App ID/Secret, redirect URI, permissões aprovadas e, para uso por clientes externos, App Review/Advanced Access. Sem estes elementos, a ligação deve mostrar estado “não configurada”, nunca fingir sucesso.
- Estado do WhatsApp continua assistido: não declarar publicação automática no Estado sem endpoint oficial suportado.

### Fotografias originais por IA
- O estúdio usará um adaptador server-side de fornecedor; o browser envia apenas o prompt e recebe a imagem final ou uma referência temporária.
- A documentação actual da OpenAI lista modelos GPT Image recentes, incluindo `gpt-image-2.5-flare` e `gpt-image-2.6-flare`; a chave API fica exclusivamente como segredo de Edge Function.
- A geração por API não é ilimitada nem garantidamente gratuita. O sistema deve aplicar quota por conta, limite global, registo de consumo e mensagem clara antes de activar qualquer fornecedor pago.
- O modo manual de cartazes e fotografias carregadas continua disponível sem IA. A função IA fica desactivada de forma segura enquanto não houver fornecedor e chave configurados.
- Imagens geradas só entram na galeria pública ou redes sociais após confirmação explícita do proprietário; não usar imagens de clientes reais sem consentimento.

### Referências oficiais
- Meta Page Feed: https://developers.facebook.com/docs/graph-api/reference/page/feed/
- Meta Page Photos: https://developers.facebook.com/docs/graph-api/reference/page/photos/
- Meta Instagram Login changelog: https://developers.facebook.com/docs/instagram/platform/instagram-api/changelog/
- Meta Instagram Media Publish: https://developers.facebook.com/docs/graph-api/reference/ig-user/media_publish/
- OpenAI Images API: https://developers.openai.com/api/reference/resources/images/methods/generate
- OpenAI image generation guide: https://developers.openai.com/api/docs/guides/tools-image-generation

## Estado de implementação em 06/12/2026

- **MOZ DIVULGA base:** PR #57 integrado em `main`.
- **Notificações e propostas de horário:** PR #64 integrado. A migration foi validada no staging; o formulário de proposta permanece oculto até a sincronização versionada do esquema de produção.
- **Aplicação dedicada:** PR #70 integra o mesmo MOZ DIVULGA na PWA a partir da main actual. Não duplica o compositor. O contador/badge de avisos continua removido.
- **Geração de fotografias IA:** PR #71 implementa a Edge Function e quotas no staging; permanece desactivada por defeito até configurar fornecedor, orçamento e flag explícita.
- **Publicação Meta:** PR #71 implementa OAuth, cifragem, publicação Facebook/Instagram e histórico no staging; permanece desactivada até configurar Meta App, permissões e App Review.

As implementações não devem ser consideradas activas em produção só por existirem em branches ou no staging. Cada função só será anunciada como disponível depois de migration, segredos, testes e deploy verificados.
