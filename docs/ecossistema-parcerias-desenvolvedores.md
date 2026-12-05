# MOZ SALÕES — Ecossistema, desenvolvimento e oportunidades estratégicas

**Estado:** enquadramento de produto e colaboração; não constitui oferta financeira, contrato, promessa de alcance nem declaração de métricas.
**Revisão:** 5 de Dezembro de 2026.

## 1. Posicionamento

O MOZ SALÕES deve ser apresentado como uma plataforma digital especializada na economia da beleza em Moçambique, com quatro dimensões complementares:

1. **Produto de consumo:** descoberta de salões, serviços, preços e profissionais.
2. **Infraestrutura profissional:** presença digital, portefólios, pedidos de atendimento e ferramentas de negócio.
3. **Ecossistema de desenvolvimento:** extensões, integrações, educação, fornecedores e serviços complementares.
4. **Activo estratégico:** potencial de integração, licenciamento, investimento ou aquisição por organizações que pretendam entrar ou expandir-se neste segmento.

A comunicação externa não deve ser um pedido genérico de ajuda financeira. Deve mostrar activos, casos de uso, formatos de colaboração, entregáveis, critérios de sucesso e oportunidades de negócio.

## 2. Públicos e proposta de valor

| Público | O que pode encontrar | Forma de colaboração |
|---|---|---|
| Marcas de beleza e bens de consumo | Contexto especializado para demonstração de produtos e campanhas temáticas | Activação de categoria, demonstração, desafio, conteúdo identificado |
| Distribuidores e retalhistas | Ligação organizada a profissionais e necessidades do sector | Catálogo, pedidos de orçamento, programa de fornecedores |
| Operadores de telecomunicações e tecnologia | Casos de uso para inclusão digital, conectividade e ferramentas móveis | Piloto de conectividade, literacia digital, apoio tecnológico |
| Instituições de ensino e formação | Canal para conteúdos, aprendizagem e ligação a oportunidades | Escola, bolsas, workshops, programas de estágio |
| Desenvolvedores e empresas de software | Problemas reais, módulos complementares e potencial de integração | Extensões, integração, manutenção, investigação aplicada |
| Investidores e grupos empresariais | Produto especializado, possibilidade de distribuição e sinergias | Investimento, joint venture, integração comercial |
| Potenciais compradores | Possibilidade de adquirir ou combinar tecnologia, produto, marca e operação | Due diligence, licenciamento, aquisição ou combinação de activos |

## 3. Portfólio de activações comerciais

As oportunidades devem ser desenhadas como produtos com escopo definido, não como espaços vagos de exposição.

### 3.1 Activação de categoria
- Associação de marca a uma categoria ou tema durante um período definido.
- Etiqueta visível de conteúdo patrocinado.
- Separação entre resultados orgânicos e conteúdo comercial.
- Relatório de entrega com impressões/interacções efectivamente registadas, quando a instrumentação estiver disponível.

### 3.2 Desafio e galeria da comunidade
- Tema, regras, período, critérios e direitos de utilização de imagem definidos antecipadamente.
- Participação voluntária; consentimento para publicação.
- Possibilidade de prémios, materiais ou mentoria fornecidos pelo parceiro.
- Moderação e política de denúncias antes da abertura.

### 3.3 Demonstração e educação
- Conteúdos técnicos sobre produtos, equipamentos e práticas.
- Identificação de patrocínio e de quem é responsável pelo conteúdo.
- Revisão de segurança e adequação quando o tema exigir competências profissionais.
- Métricas de conclusão/participação apenas quando realmente recolhidas.

### 3.4 Programa de capacitação
- Workshops, bolsas, formação digital, estágios ou mentoria.
- Critérios de selecção, vagas, calendário e resultados esperados.
- Relatório de execução com participantes efectivos e conclusão, sem extrapolações.

### 3.5 Ferramentas e inclusão digital
- Apoio a ferramentas gratuitas para pequenos negócios, fotografia, QR, cartazes, literacia digital ou conectividade.
- Entregáveis claros: sessões, materiais, ferramentas disponibilizadas e utilização observada.
- Sem exclusividade sobre dados pessoais dos utilizadores.

### 3.6 Pesquisa e inteligência de mercado
- Relatórios agregados de oferta publicada, categorias e cobertura geográfica.
- Metodologia, janela temporal, cobertura e limitações sempre declaradas.
- Supressão de grupos pequenos e qualquer dimensão que permita identificar pessoas ou negócios individuais.
- Não inferir procura, rendimento ou dimensão de mercado a partir de dados incompletos.

## 4. Ferramentas funcionais já disponíveis para validação

A página `gestao-salao.html` disponibiliza uma primeira caixa de ferramentas que pode ser experimentada sem conta e sem integração paga:

- Simulador de capacidade diária e mensal com profissionais, duração média, pausas e ocupação prevista.
- Lista local de equipa, com funções, adição, remoção e exportação CSV.
- Planeador de reposição de consumíveis por stock, consumo médio, prazo de entrega e reserva.
- Calculadora de ponto de equilíbrio com custos fixos, preço médio e custo variável.

**Limitações assumidas:** os cálculos são estimativas; a lista de equipa permanece no navegador e não sincroniza entre dispositivos; não existem nesta versão contas de equipa, permissões por filial, integração com fornecedores, compras, facturação ou relatórios de vendas. Não introduzir dados sensíveis. A evolução destas capacidades deve ser feita por módulos, com testes de isolamento, consentimento e segurança antes de qualquer integração com dados reais.

A área de desenvolvedores deve usar estas ferramentas como base de demonstração e propor melhorias concretas, em vez de tratar todos os módulos como ideias ainda inexistentes.

## 5. Indicadores e prestação de contas

Antes de qualquer piloto, seleccionar poucos indicadores directamente ligados ao objectivo:

- **Exposição:** impressões válidas e alcance apenas se tecnicamente medido.
- **Interacção:** cliques, visualizações completas, partilhas ou participação, conforme instrumentação.
- **Adopção:** inscrições voluntárias, utilização da ferramenta ou conclusão de actividade.
- **Capacitação:** participantes inscritos, presentes e que concluíram.
- **Negócio:** pedidos de contacto ou leads voluntariamente submetidos, sem garantir conversão.
- **Qualidade:** satisfação recolhida com metodologia e amostra descritas.

Cada relatório deve indicar período, fonte, método de contagem, duplicações conhecidas, limitações e se o número é observado ou estimado. Não publicar estatísticas enquanto não existir medição verificável.

## 5. Área de desenvolvedores

### O que está disponível
- Repositório público do projecto e fluxo de colaboração por Pull Request.
- Frontend web mobile-first e PWA.
- Backend central Supabase, com autenticação, dados e armazenamento.
- Testes automatizados e verificações de segurança no processo de desenvolvimento.

### O que ainda não deve ser anunciado como disponível
- API pública geral para terceiros.
- Chaves de programador, SDK, webhooks externos ou sandbox pública.
- Acesso a dados privados de clientes, profissionais ou marcações.
- Garantias de SLA, suporte empresarial ou compatibilidade estável de endpoints internos.

### Condições mínimas para uma futura API
1. Casos de uso e recursos aprovados.
2. Autenticação e autorização por escopos.
3. Separação entre dados públicos e privados.
4. Limites de taxa, quotas e protecção contra abuso.
5. Registo de auditoria e revogação de credenciais.
6. Ambiente de sandbox com dados sintéticos.
7. Documentação OpenAPI, exemplos e política de versões.
8. Termos de utilização, privacidade, suporte e resposta a incidentes.

### Áreas para contribuição técnica
- Acessibilidade e internacionalização.
- Performance e funcionamento em redes lentas.
- Ferramentas de gestão para profissionais.
- Portefólios e optimização de imagens.
- Educação, oportunidades e fornecedores.
- Segurança, qualidade, observabilidade e testes.
- Indicadores agregados e protecção contra reidentificação.

Todas as contribuições devem passar por branch, revisão, testes e validação. Nunca colocar chaves secretas, credenciais, dados reais de clientes ou dumps de produção em issues, commits, exemplos ou ambientes de demonstração.

## 6. Investimento, integração e aquisição

A comunicação deve admitir diferentes operações sem sugerir que a plataforma está necessariamente à venda:

- parceria de distribuição ou integração;
- investimento estratégico ou financeiro;
- licenciamento de componentes ou marca, mediante direitos confirmados;
- joint venture ou desenvolvimento conjunto;
- aquisição de activos ou da operação, se essa opção vier a ser considerada pelos titulares.

### Pacote de avaliação (data room) a preparar quando houver interesse qualificado
- demonstração do produto e inventário de funcionalidades por estado: produção, teste, protótipo e roadmap;
- arquitectura de alto nível, dependências e custos operacionais;
- documentação de propriedade intelectual, licenças de terceiros e cadeia de titularidade;
- mapa de dados, privacidade, segurança, RLS e resposta a incidentes;
- histórico de versões, testes, riscos e dívida técnica;
- métricas verificáveis com metodologia, período e limitações;
- modelo de negócio, hipóteses, custos e cenários, claramente separados de resultados reais;
- responsabilidades, equipa, contratos e dependências críticas.

Não partilhar credenciais, chaves, dados pessoais, dados de produção ou informação comercial sensível numa apresentação pública. A due diligence deve ser gradual, com controlo de acesso e acordos apropriados.

## 7. Regras de comunicação

**Fazer:**
- apresentar oportunidades específicas, entregáveis e valor para ambas as partes;
- usar demonstrações do produto e ferramentas que funcionam;
- identificar claramente o que está disponível e o que está planeado;
- publicar resultados somente depois de medidos;
- apresentar publicidade e patrocínio com transparência.

**Não fazer:**
- pedir donativos ou apoio sem contrapartida definida;
- afirmar número de utilizadores, receitas, parceiros ou cobertura sem evidência;
- prometer alcance, vendas, conversões ou exclusividade sem contrato;
- vender posições orgânicas como recomendações independentes;
- disponibilizar dados pessoais ou listas de contactos;
- chamar API, marketplace, certificação ou serviço de produção a algo que ainda é apenas roadmap.

## 8. Sequência de implementação

1. Publicar o hub de ecossistema e o portal de desenvolvedores com estado e limites claros.
2. Organizar um inventário interno de activos, funcionalidades, direitos e riscos.
3. Preparar um catálogo de pilotos e activações com custos e entregáveis calculáveis.
4. Implementar medição respeitadora da privacidade antes de vender relatórios de campanha.
5. Construir primeiro as ferramentas de maior utilidade para profissionais e clientes.
6. Auditar e testar qualquer marketplace, API ou integração antes de a anunciar.
7. Preparar um data room controlado apenas quando existir interesse estratégico qualificado.

## 9. Contacto

Canal de contacto publicado no projecto: **mozdigitalmarket@gmail.com**. As propostas devem indicar organização, objectivo, público, território, prazo, recursos envolvidos e resultado esperado. O envio de uma proposta não cria obrigação de aceitação, reserva de espaço ou contrato.


## 10. Programa de salões parceiros e desafios técnicos especializados

O programa de salões parceiros é uma proposta de co-criação, não uma certificação, serviço empresarial já lançado ou contrato de piloto activo. Pretende envolver salões com equipas, várias especialidades ou múltiplas unidades na validação de requisitos.

### Perfis prioritários

- **Salão de unidade única com equipa:** catálogo, horários por profissional, pedidos e comunicação.

- **Salão multi-serviço:** categorias, duração, recursos, preços por serviço e portefólio.

- **Grupo multi-unidade:** marca central, páginas por filial, permissões por unidade, catálogo comum e diferenças locais, consolidação de indicadores.

- **Barbearia ou estúdio especializado:** agenda rápida, profissionais, recorrência, serviços adicionais e gestão de capacidade.

### Desafios para desenvolvedores

1. Operações multi-filial e RBAC por organização/unidade.

2. Agenda, capacidade, duração, conflitos e lista de espera.

3. Fidelização e CRM com consentimento, minimização e opt-out.

4. Catálogo e pedidos de orçamento para fornecedores.

5. Indicadores de negócio e relatórios agregados com privacidade.

6. Performance, acessibilidade, observabilidade e testes.

### Critérios de aceitação

Cada proposta deve indicar utilizador-alvo, problema, fluxo, modelo de dados, permissões, riscos, dependências, critérios de sucesso e plano de reversão. O trabalho inicia em branch e ambiente de teste, com dados sintéticos. Nenhum programador recebe credenciais de produção ou acesso a dados privados por participar numa proposta.

### Modelo de participação

O salão parceiro define um ponto focal, disponibiliza feedback e valida cenários com dados fictícios ou minimizados. O MOZ SALÕES define o âmbito, controla a arquitectura e decide a integração após revisão. Qualquer remuneração, prémio, patrocínio, acesso a dados ou exclusividade depende de acordo escrito separado.

## 11. Ferramenta de fidelização de clientes

A página `fidelizacao.html` permite ao salão:
- definir nome do programa, número de visitas e recompensa;
- criar cartões por código curto, sem exigir telefone ou e-mail;
- registar visitas e marcar recompensas como utilizadas;
- consultar totais de cartões, visitas e recompensas;
- exportar a lista em CSV.

**Limites assumidos:** os dados permanecem no navegador/dispositivo; não há sincronização entre profissionais ou filiais, autenticação de funcionários, prevenção de fraude, mensagens automáticas ou validação central da recompensa. O salão deve evitar dados pessoais e confirmar manualmente a entrega da recompensa. A evolução para CRM multiutilizador exige consentimento, controlo de acesso, auditoria, minimização e mecanismos de eliminação/exportação dos dados.

## 12. Academia da Beleza

A página `academia.html` apresenta cinco microformações introdutórias com conteúdos e perguntas de verificação:
- atendimento e experiência do cliente;
- higiene e organização do espaço;
- consulta, consentimento e respeito;
- fotografia e portefólio profissional;
- organização e sustentabilidade do salão.

O progresso pode ser guardado localmente, exportado em CSV e impresso. Não há certificação, avaliação acreditada, tutor, conta, sincronização ou validação de competências. Os conteúdos são gerais e devem ser revistos por profissionais qualificados antes de serem usados como material formal de formação. Esta área pode evoluir com escolas, formadores, marcas e distribuidores, sem anunciar parcerias antes de existirem acordos.
