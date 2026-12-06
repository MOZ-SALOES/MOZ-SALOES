# Separação entre o site e a aplicação MOZ SALÕES

## Site público
O site continua a ser a porta de entrada pública e pesquisável: apresentação do projecto, páginas SEO de salões, descoberta de serviços, conteúdos, oportunidades, parceiros e informação para novos profissionais. A navegação do site mantém o seu cabeçalho, menus e páginas editoriais.

## Aplicação instalada
A instalação PWA passa a abrir `app.html`, uma experiência própria, em modo standalone, sem o cabeçalho nem a navegação do site. A aplicação inclui:
- Início personalizado depois da autenticação.
- Navegação inferior própria: Início, Descobrir, Marcações, Avisos e Conta.
- Pesquisa compacta de salões e serviços.
- Pedidos de marcação e acompanhamento de estados.
- Resposta do proprietário: aceitar, recusar ou propor data/hora alternativa.
- Resposta do cliente à proposta: aceitar ou rejeitar.
- Centro de notificações e sincronização por conta.
- Notificações push do sistema, quando o navegador, a permissão e as chaves VAPID estiverem configurados.
- Ferramentas locais: calculadora de comissões, ponto de reposição de stock e lista de tarefas.
- Partilha nativa do perfil quando o dispositivo suporta `navigator.share`.
- Consulta offline de perfis, marcações e notificações anteriormente sincronizados.

## Offline e privacidade
A aplicação guarda apenas dados que já foram carregados para permitir consulta sem rede. Uma marcação nova nunca é apresentada como enviada quando o dispositivo está offline; o utilizador é informado de que precisa de Internet. Leituras de notificações feitas offline ficam numa fila local e sincronizam quando a ligação regressa. Os dados privados em cache são separados por utilizador e limpos no logout.

## Instalação e notificações
O Web App Manifest usa `app.html` como `start_url`. O Service Worker guarda o shell dedicado e encaminha os avisos push para o centro de notificações da aplicação. A chave pública VAPID de produção continua por configurar; nenhuma chave privada ou segredo foi adicionado ao frontend.

## Dependências de publicação
Esta experiência está empilhada sobre a PR #61, que contém a base de notificações e a migração para propostas de horário. A PR da aplicação deve ser integrada depois dessa base. Não publicar nem aplicar migrações sem os testes e a validação do esquema de produção.
