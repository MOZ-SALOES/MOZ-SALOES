# MOZ SALÕES — Plano de evolução do produto, confiança e assistência inteligente

**Estado:** proposta de produto para implementação faseada  
**Data da revisão:** 3 de Dezembro de 2026  
**Princípio:** reutilizar o directório, os dados, a autenticação, as marcações e as permissões existentes. Não criar uma segunda base de dados nem duplicar mecanismos.

## 1. Direcção do produto

O MOZ SALÕES deve evoluir de directório para um ecossistema especializado em beleza em Moçambique:

- Clientes descobrem serviços, comparam preços, encontram profissionais e pedem atendimento.
- Salões e profissionais independentes recebem oportunidades, apresentam trabalho e gerem a sua presença.
- A plataforma ajuda a resolver problemas, protege a confiança e torna a informação mais transparente.
- Parceiros podem apoiar iniciativas identificáveis e mensuráveis, sem comprar recomendações orgânicas nem receber dados pessoais.

A gratuitidade da pesquisa e das funções essenciais deve continuar a ser uma vantagem. Qualquer receita futura deve ser transparente e não bloquear a utilização básica.

## 2. Problemas observados em plataformas do sector e resposta MOZ SALÕES

Esta análise usa páginas públicas de avaliações, documentação de apoio e informação comercial. São relatos e temas observados, não prova de que todos os utilizadores tenham a mesma experiência nem uma auditoria independente às empresas.

| Problema relatado no sector | Resposta de produto MOZ SALÕES |
|---|---|
| Taxas, comissões ou cobranças pouco claras | Mostrar sempre quem cobra, porquê, quando e quanto. Não activar cobranças sem acordo explícito e recibo/estado visível. |
| Pagamentos, estornos e reembolsos difíceis de resolver | Enquanto pagamentos da plataforma estiverem desligados, não fingir que há checkout. Se forem introduzidos no futuro, exigir histórico, referência, estado e canal de disputa. |
| Marcações não reconhecidas, duplicadas ou sem confirmação | Estados claros: pedido enviado, aceite, recusado, cancelado e concluído. Só dizer “confirmada” após aceitação real do profissional. |
| Cancelamentos de última hora e faltas | Política de cancelamento visível antes do pedido; registo de alterações; lembretes de baixo custo; não cobrar multas automáticas nesta fase. |
| Profissional ou salão não responde | Mostrar última actualização do perfil quando disponível, canais alternativos e um aviso para confirmar antes de deslocação. Mais tarde, medir tempos de resposta apenas com dados reais. |
| Avaliações falsas ou impossibilidade de contestar uma avaliação | Permitir avaliações verificadas apenas depois de atendimento concluído; direito de resposta, denúncia e moderação; preservar avaliações antigas como não verificadas. |
| Perfis, preços, fotografias ou contactos desactualizados | Ferramenta simples para actualizar dados, indicar “última actualização”, permitir denúncia e pedir reconfirmação periódica. |
| Apoio ao cliente lento ou difícil de encontrar | Centro de Ajuda visível, pesquisa por perguntas, pedido de apoio com número de referência e encaminhamento humano quando necessário. |
| Aplicações pesadas ou dependentes de instalação | Experiência mobile-first, PWA, modo de baixo consumo de dados, imagens optimizadas e pesquisa essencial acessível no navegador. |

### Fontes públicas consultadas

- Booksy — avaliações e queixas de clientes/profissionais: https://www.trustpilot.com/review/booksy.com e https://www.capterra.com/p/142741/Booksy/
- Fresha — avaliações e comentários sobre pagamentos, comissões e cancelamentos: https://www.capterra.com/p/142138/Shedul-com/ e https://www.softwareadvice.com/retail/shedul-profile/reviews/
- Treatwell — ajuda sobre reclamações e cancelamentos: https://help.treatwell.co.uk/1000252-how-can-i-make-a-complaint e https://help.treatwell.co.uk/1000256-what-do-i-do-if-a-salon-cancels-my-booking
- Contexto local: Fresha em Maputo/Matola: https://www.fresha.com/lp/pt/bt/salões-de-beleza/mz-maputo
- Contexto local: MOZinONE e o seu sistema de reservas: https://app.mozinone.co.mz/ e https://app.mozinone.co.mz/en/sistema-de-reservas/

## 3. Funcionalidades a acrescentar

### A. Descoberta e exposição dos salões

1. **Cartões de salão mais informativos:** fotografia principal real, nome, categoria, bairro, modalidade de atendimento, serviços em destaque, intervalo de preços quando calculável e acções claras.
2. **Galeria profissional:** fotografias reais por tipo de serviço; ampliar imagem; indicar quando o conteúdo foi actualizado. Não usar imagens de demonstração como se fossem trabalhos do salão.
3. **Menu de serviços legível:** nome, descrição curta, preço ou “sob consulta”, duração quando fornecida e modalidade (no salão/domicílio).
4. **Perfil público completo:** contactos, mapa ou referência, horário publicado, serviços, preços, perguntas frequentes e partilha.
5. **Ordenação explicável:** distância apenas quando localização for autorizada; preço; actualização recente; nome. Conteúdo patrocinado sempre identificado e separado.
6. **Modo económico:** thumbnails, carregamento progressivo, evitar vídeos automáticos e manter pesquisa textual leve.
7. **Páginas indexáveis por salão e serviço:** metadados e links partilháveis, sem expor campos privados.

### B. Oportunidades e rendimento para profissionais

1. **MOZ CONNECT:** cliente publica um pedido; profissionais compatíveis enviam propostas com preço, horário, zona e portefólio. O cliente compara e escolhe. Auditar primeiro a tabela `inquiries` e os fluxos actuais.
2. **Vagas Disponíveis:** profissional publica um horário livre e a validade desse horário. Verificar conflitos com marcações existentes antes de apresentar disponibilidade.
3. **Pedido de orçamento:** para serviços cujo preço depende do comprimento, estilo, material ou deslocação, permitir perguntas e proposta antes da marcação.
4. **Agenda de oportunidades:** pedidos abertos, propostas enviadas, propostas aceites e pedidos expirados, sempre isolados por conta.
5. **QR Profissional:** QR para a página pública, cartão digital e texto de divulgação partilhável.
6. **Programa de recomendação transparente:** links de referência opcionais, sem spam e sem prometer prémios que não estejam financiados.

### C. Confiança, segurança e qualidade

1. **Passaporte de Confiança MOZ:** estados independentes e verificáveis — perfil registado, titularidade confirmada, dados reconfirmados, atendimento concluído e avaliação verificada.
2. **Livro de Atendimento:** avaliações apenas após uma marcação concluída e elegível; resposta do profissional; denúncia e revisão administrativa.
3. **Centro de Resolução:** formulário para reportar perfil falso, preço divergente, ausência, cancelamento, comportamento inadequado ou suspeita de fraude. Gerar referência e estado do caso.
4. **Histórico de alterações relevantes:** registar alterações de preço, horário e estado de marcação sem expor dados privados.
5. **Política de cancelamento visível:** cada profissional informa as condições antes do pedido; o cliente confirma que as leu.
6. **Protecção contra abuso:** limites de frequência, validação de entradas, prevenção de spam, moderação e auditoria de acções administrativas.

### D. Retenção e experiência do cliente

1. **MOZ Beauty Book:** favoritos, estilos guardados, histórico de atendimentos e repetição de pedido; tudo privado à conta do cliente.
2. **Lembretes económicos:** notificações dentro da aplicação/PWA quando suportadas; não prometer SMS ou WhatsApp automáticos sem integração e custos confirmados.
3. **Listas pessoais:** “quero experimentar”, “os meus profissionais” e “para uma ocasião”.
4. **Comparação justa:** comparar serviços equivalentes, mostrar preço publicado e data de actualização; nunca inferir qualidade a partir do preço.
5. **Acessibilidade:** contraste, navegação por teclado, rótulos de formulários, texto simples e suporte a ecrãs pequenos.

### E. Observatório do Mercado e parceiros

1. **Observatório do Mercado:** tendências agregadas de pesquisas, serviços procurados, faixas de preço e distribuição por província/bairro.
2. Só publicar métricas calculadas a partir de eventos reais, com período, metodologia e dimensão da amostra.
3. Não publicar células pequenas que permitam identificar uma pessoa ou negócio; aplicar limiares mínimos e agregação.
4. **Área de parcerias:** formatos de apoio a formação, literacia digital, campanhas educativas, conectividade e capacitação de profissionais.
5. Publicidade identificada como “Patrocinado”; sem vender posição orgânica como recomendação neutra.
6. Relatórios para parceiros devem conter métricas verificáveis, sem listas de clientes, telefones ou dados individuais.

## 4. Assistente MOZ 24/7 — abordagem segura e sustentável

O site já contém um Centro de Ajuda com respostas pré-escritas. A evolução recomendada é melhorar essa base antes de contratar ou integrar um modelo de IA.

### Etapa 1 — Assistente útil sem custo por mensagem

- Pesquisa em linguagem natural sobre as perguntas e respostas aprovadas.
- Respostas determinísticas sobre registo, pesquisa, preços, marcações, segurança e utilização.
- Guias passo a passo e links directos para a área correcta.
- Recolha opcional de uma descrição de problema e criação de referência, apenas depois de auditar as permissões e o mecanismo de suporte.
- Mensagem explícita quando não sabe responder; não inventar políticas nem confirmar acções que não executou.
- Disponibilidade contínua enquanto o site estiver acessível, sem afirmar que existe um operador humano 24 horas.

### Etapa 2 — IA opcional, com controlo de custos

- A IA só deve ser activada se existir um fornecedor e um plano gratuito sustentável ou financiamento aprovado.
- Nunca colocar chaves secretas no JavaScript público. A chamada deve passar por uma função de servidor segura, com limites, protecção contra abuso e registos sem conteúdo sensível.
- Limitar tamanho e frequência das mensagens; aplicar quotas e desligar automaticamente a IA quando o limite gratuito for atingido.
- Fallback imediato para o Centro de Ajuda determinístico.
- Não enviar palavras-passe, tokens, dados de pagamento, contactos privados ou conteúdo de conversas de outros utilizadores ao modelo.
- Mostrar que é uma IA, explicar limitações e oferecer encaminhamento humano.
- Não permitir que a IA aprove salões, suspenda contas, altere preços, aceite marcações, publique avaliações ou execute pagamentos.
- Para aconselhamento médico/dermatológico, recomendar avaliação por profissional de saúde; não diagnosticar nem prescrever.

### Etapa 3 — Assistentes especializados

- **Assistente do cliente:** ajuda a encontrar categorias e filtros, explica diferenças entre serviços e prepara perguntas para o profissional.
- **Assistente do profissional:** ajuda a escrever descrições, organizar serviços, preparar respostas e criar materiais de divulgação; o profissional confirma antes de publicar.
- **Assistente administrativo:** resume denúncias e sinaliza padrões para revisão humana; nunca decide automaticamente sanções.
- **Assistente de acessibilidade:** pode orientar por voz no futuro, mas apenas com permissões explícitas e alternativa textual.

### Limite importante de “24/7”

Um chatbot no site pode responder automaticamente a qualquer hora, mas não significa que uma pessoa esteja sempre disponível, nem que o sistema possa contactar profissionais, enviar WhatsApp ou resolver disputas fora dos canais e integrações realmente activos. A interface deve dizer exactamente o que está disponível.

## 5. Regras de interface para a próxima revisão visual

- Manter a marca azul e o estilo simples, com hierarquia visual consistente.
- Dar prioridade à pesquisa e aos serviços, não a banners publicitários.
- Usar fotografias reais, nítidas e com proporção consistente; não cortar trabalhos importantes.
- Mostrar primeiro o nome, localização, serviço e preço; detalhes secundários ficam abaixo.
- Distinguir claramente perfil confirmado, perfil registado e anúncio patrocinado.
- Criar navegação curta: Explorar, Preciso Agora, Pedidos, Favoritos, Ajuda e Área Profissional (conforme sessão).
- No telemóvel, usar botões grandes, filtros acessíveis e cartões em coluna única.
- Evitar pop-ups intrusivos, animações pesadas e carrosséis automáticos.
- Incluir estados de carregamento, sem resultados, erro de ligação e actualização de dados.
- Nunca ocultar o estado real da ligação ao Supabase.

## 6. Sequência de implementação recomendada

| Fase | Trabalho | Dependência / condição de entrada |
|---|---|---|
| 0 | Fechar PRs abertas com testes e revisão | Confirmar estado do CI, conflitos e deploy |
| 1 | Auditoria visual e de acessibilidade; optimizar cartões e perfis | Não alterar dados nem fluxos de Auth |
| 2 | Melhorar Centro de Ajuda e suporte determinístico | Reutilizar conteúdo actual; sem fornecedor de IA |
| 3 | QR profissional e Radar de Preços | Reutilizar perfis, serviços e preços publicados |
| 4 | Vagas Disponíveis e MOZ CONNECT | Auditar `inquiries`, `appointments`, RLS e conflitos |
| 5 | Passaporte de Confiança e Livro de Atendimento | Resolver ciclo de atendimento concluído e avaliações |
| 6 | MOZ Beauty Book | Auditar favoritos, marcações e privacidade por utilizador |
| 7 | Observatório e área de parceiros | Dados suficientes, agregação e limiares de privacidade |
| 8 | IA opcional e assistentes especializados | Fornecedor, custos, função segura, limites e revisão humana |

## 7. Indicadores a medir — sem inventar números

- Perfis completos e reconfirmados.
- Pesquisas sem resultados, por serviço e região.
- Cliques em contactos e pedidos enviados.
- Taxa de resposta e tempo de resposta, quando mensuráveis.
- Pedidos aceites, recusados, cancelados e concluídos.
- Percentagem de serviços com preço e duração publicados.
- Perfis denunciados e tempo de resolução.
- Utilização do Centro de Ajuda e perguntas sem resposta.
- Desempenho mobile, peso transferido e erros de carregamento.
- Origem de visitas e conversões apenas com medição transparente e consentimento adequado.

Não publicar métricas de vaidade sem fonte, período e metodologia.

## 8. Salvaguardas técnicas obrigatórias

- Reutilizar as tabelas, consultas e componentes actuais sempre que possível.
- Não criar uma segunda base de dados nem replicar o directório.
- Não alterar Auth, marcações, RLS, pagamentos ou schema de produção sem auditoria, migração segura, testes e validação.
- Trabalhar em branches e PRs; executar os controlos existentes e rever o diff.
- Não introduzir dependências pagas, chaves secretas no frontend ou chamadas externas ilimitadas.
- Testar em Android, iPhone e desktop, com rede lenta e sem rede.
- Manter as funções essenciais gratuitas e acessíveis.

## 9. Critério de sucesso

Uma funcionalidade só deve ser considerada pronta quando resolve um problema real, usa dados correctos, tem permissões testadas, explica as suas limitações, funciona em telemóvel e não quebra o que já existe. A ambição é crescer com confiança e utilidade — não com promessas, métricas fabricadas ou custos escondidos.
