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
