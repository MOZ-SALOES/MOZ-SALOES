# MOZ SALÕES — Estratégia de crescimento sem custos obrigatórios

**Revisão:** 5 de Dezembro de 2026  
**Objectivo:** aumentar a utilidade do site e da aplicação sem criar despesas recorrentes, dependências pagas ou consumo desnecessário de serviços externos.

## 1. Princípio central

O MOZ SALÕES deve adoptar primeiro funcionalidades executadas no próprio navegador e bibliotecas de código aberto, sempre que isso seja tecnicamente adequado. Uma ferramenta que funciona localmente, sem API externa, pode servir clientes e profissionais sem consumir quotas de IA, mensagens, mapas, armazenamento remoto ou processamento no servidor.

**Custo zero não significa recursos infinitos.** Planos gratuitos têm limites, políticas de utilização, alterações de condições e regras anti-abuso. A arquitectura deve evitar custos automáticos e degradar de forma segura quando uma quota gratuita deixa de estar disponível.

## 2. Tecnologias gratuitas a explorar primeiro

| Tecnologia | Utilização no MOZ SALÕES | Limite a respeitar |
|---|---|---|
| HTML, CSS e JavaScript nativos | Ferramentas, formulários, calculadoras e interfaces | O trabalho de manutenção e testes continua a existir |
| IndexedDB | Planos, cadernos, rascunhos e dados locais estruturados | Quota depende do navegador e do espaço do dispositivo |
| Cache API e Service Worker | Páginas e recursos disponíveis offline | A cache pode ser removida pelo navegador; não substitui cópias de segurança |
| Canvas e APIs de imagem | Redimensionar, comprimir e preparar fotografias no dispositivo | Consome memória e bateria; testar em telemóveis modestos |
| Web Share API | Partilhar links, texto e ficheiros quando suportado | Compatibilidade varia; fornecer alternativa de copiar/transferir |
| Web App Manifest | Instalação da PWA e experiência própria da aplicação | Instalação e algumas capacidades variam por sistema operativo |
| Bibliotecas open source com licença compatível | QR, gráficos, edição e outras capacidades específicas | Fixar versão, preservar licença, auditar dependências e evitar scripts remotos |
| GitHub Pages | Publicação estática do site | Limites de tamanho, largura de banda e frequência de publicação |
| Supabase Free, quando adequado | Autenticação, base de dados e funções existentes | Quotas de armazenamento, egress, compute e inactividade; monitorizar antes de escalar |

## 3. Limites oficiais que impedem promessas de “ilimitado”

### GitHub Pages

A documentação oficial indica, entre outros limites, um tamanho máximo publicado de 1 GB e um limite suave de largura de banda de 100 GB por mês. O repositório de origem tem limite recomendado de 1 GB. A publicação pode ainda estar sujeita a limites de utilização.

Fonte: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits

### Supabase Free

A página de preços e a documentação oficial apresentam quotas gratuitas para base de dados, armazenamento, utilizadores activos e transferência de dados. A página de preços indica também que projectos gratuitos podem ser pausados após uma semana de inactividade. As quotas podem mudar; confirmar sempre a página oficial antes de desenhar uma nova dependência.

Fontes:
- https://supabase.com/pricing
- https://supabase.com/docs/guides/platform/billing-on-supabase
- https://supabase.com/docs/guides/storage/serving/bandwidth

### Armazenamento no dispositivo

IndexedDB e Cache API são adequadas para aplicações offline, mas as quotas e políticas de remoção dependem do navegador, sistema operativo, espaço disponível e modo de navegação. O armazenamento local normal é frequentemente best-effort. O utilizador deve poder exportar ou guardar cópias dos dados importantes.

Fonte: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria

## 4. Regras para cada nova funcionalidade

1. **Sem custo recorrente obrigatório:** preferir processamento local e código estático.
2. **Sem API por defeito:** só usar um serviço externo quando trouxer valor que não seja razoável obter localmente.
3. **Sem chave secreta no frontend:** qualquer segredo deve permanecer no servidor e nunca no repositório público.
4. **Sem dependência silenciosa:** se um serviço gratuito falhar ou atingir quota, a funcionalidade deve informar e oferecer alternativa.
5. **Sem duplicar dados:** reutilizar a base de dados e os fluxos actuais; não criar uma segunda base de dados para a mesma informação.
6. **Sem sincronização falsa:** dados locais só são sincronizados quando existir implementação real, autenticação adequada e tratamento de conflitos.
7. **Offline com honestidade:** páginas e dados previamente guardados podem funcionar offline; pesquisa remota, marcações e notificações dependem de ligação e serviços activos.
8. **Imagens económicas:** comprimir no dispositivo, usar formatos adequados, miniaturas, carregamento progressivo e evitar reprodução automática de vídeo.
9. **Licenças respeitadas:** registar nome, origem, versão e licença de bibliotecas externas; preferir MIT, Apache-2.0 ou BSD compatíveis e preservar avisos.
10. **Sem recolha desnecessária:** ferramentas pessoais locais não devem enviar fotografias, notas ou listas para o servidor sem uma finalidade clara e consentimento.

## 5. Funcionalidades já introduzidas nesta linha de evolução

| Ferramenta | Valor para o utilizador | Execução / armazenamento |
|---|---|---|
| Meu Plano de Beleza | Planeia serviços, orçamento e preparação para ocasiões | JavaScript local + localStorage; exportação e importação |
| Meu Caderno de Inspirações | Guarda referências visuais e notas para mostrar ao profissional | IndexedDB local + compressão no dispositivo |
| Gerador de QR Code | Cria QR para perfil, catálogo, contacto ou redes sociais | Biblioteca open source local; exportação PNG |
| Kit de divulgação do proprietário | Abre o gerador QR já preenchido com o link do perfil publicado | Reutiliza o URL público existente |

Estas ferramentas não exigem novos serviços pagos nem enviam o seu conteúdo pessoal para Supabase.

## 6. Próximas áreas de exploração

### Cliente
- Comparação de serviços equivalentes com data de actualização do preço.
- Lista de ocasiões e preparação por etapas.
- Colecção de estilos favoritos e referências.
- Histórico local de cuidados, com exportação e controlo do utilizador.
- Modo de baixo consumo de dados e páginas previamente guardadas.

### Profissional
- Catálogo público partilhável e QR do perfil.
- Ferramentas de orçamento e preparação de campanhas.
- Modelos de respostas e textos de divulgação editáveis.
- Checklist de qualidade e completude do perfil.
- Rascunhos locais que só são publicados após confirmação.

### Plataforma
- Centro de Ajuda pesquisável e determinístico antes de integrar IA paga.
- Melhorias de acessibilidade, desempenho e instalação PWA.
- Medição agregada com metodologia e privacidade.
- Oportunidades de formação, conectividade e patrocínio com resultados verificáveis.

### Funcionalidades que exigem auditoria antes de implementar

MOZ CONNECT, vagas disponíveis, propostas de orçamento, histórico de atendimento, avaliações verificadas e sincronização entre dispositivos exigem análise dos dados existentes, RLS, permissões e conflitos com marcações. Não devem ser criadas apenas como interfaces de demonstração.

## 7. Critério de entrada em produção

Uma funcionalidade só pode ser integrada na versão principal quando:

- resolve uma necessidade real de cliente, profissional ou operador;
- não introduz custos ou dependências pagas sem aprovação;
- tem limites e comportamento offline explicados;
- respeita privacidade e permissões;
- passa os testes automatizados relevantes em desktop e telemóvel;
- não quebra pesquisa, autenticação, marcações, notificações ou o directório;
- tem instruções de recuperação ou remoção se falhar.

**Meta:** crescer por utilidade, confiança e qualidade, não pelo número de integrações ou por promessas de recursos ilimitados.
