# MOZ SALÕES — Arquitectura gratuita, ferramentas abertas e plano de escala

**Revisão:** 3 de Dezembro de 2026  
**Objectivo:** maximizar funcionalidades e capacidade com ferramentas gratuitas, abertas ou com quotas gratuitas previsíveis, sem assumir que qualquer serviço é ilimitado.  
**Regra de segurança:** não migrar dados, autenticação, RLS, marcações ou pagamentos sem auditoria, testes e plano de reversão.

## 1. Decisão principal

Separar claramente três camadas:

1. **Frontend público e páginas estáticas:** alojamento CDN com entrega de ficheiros estáticos gratuita e adequada a um produto comercial.
2. **Dados e autenticação:** manter o Supabase actual como fonte única de verdade, optimizando consultas, armazenamento e eventos.
3. **Serviços adicionais:** só acrescentar funções de servidor, armazenamento externo, mapas ou métricas quando houver uma necessidade medida.

O GitHub continua a ser a casa do código, histórico, revisão por PR e testes. Não deve ser confundido com um alojamento comercial ilimitado.

## 2. Ferramentas recomendadas

| Necessidade | Opção inicial | Limite / cuidado | Decisão |
|---|---|---|---|
| Código, versões e colaboração | GitHub | Limites de Actions e políticas da conta; manter CI eficiente | Manter |
| Entrega do frontend | Cloudflare Pages / Workers Static Assets | Pages Free documenta 500 builds/mês e 20.000 ficheiros; pedidos de ficheiros estáticos são gratuitos e ilimitados. Funções dinâmicas têm quotas próprias | Preparar migração do frontend |
| Base de dados e Auth | Supabase actual | Free: 500 MB de base de dados, 1 GB de Storage, 50.000 MAU, 5 GB de egress + 5 GB de cached egress, 2 milhões de mensagens Realtime e 200 ligações simultâneas de pico; projectos Free podem pausar após uma semana de inactividade | Manter, medir e optimizar |
| Imagens | Supabase Storage actual + compressão no dispositivo | Quota Free de 1 GB; não guardar originais gigantes nem duplicar variantes | Manter por agora |
| Armazenamento alternativo | Cloudflare R2 | Camada gratuita: 10 GB-mês, 1 milhão de operações Class A, 10 milhões Class B; sem cobrança de egress para Internet. Exige integração, políticas e gestão de custos | Só avaliar quando Storage/egress justificar |
| Optimização de imagens | WebP no navegador; Cloudflare Images transformations se necessário | Transformations Free: até 5.000 transformações únicas/mês; não inclui alojamento gratuito de imagens no Images | Preferir compressão local |
| Métricas agregadas do site | Cloudflare Web Analytics | Gratuito e focado em métricas de utilização/performance; não substitui métricas de negócio nem prova conversões | Activar depois da migração |
| Mapas | Leaflet ou MapLibre (código aberto) | A biblioteca é gratuita; os servidores de tiles não são automaticamente ilimitados. Os tiles públicos do OpenStreetMap têm política de utilização e podem bloquear tráfego abusivo | Manter atribuição e preparar fornecedor de tiles substituível |
| Notificações | Notificações internas + Supabase Realtime selectivo + PWA | Realtime tem quotas; notificações push dependem do suporte/permissões do navegador e não garantem entrega | Evitar SMS pago e polling agressivo |
| Cartazes e conteúdos | Modelos próprios + Canva Free opcional | Funcionalidades e elementos variam no plano gratuito | Não tornar Canva dependência do produto |
| Assistente de ajuda | FAQ determinística e pesquisa local | IA externa pode introduzir custo, privacidade e dependência | Começar sem IA |

## 3. Atenção especial ao alojamento actual

A documentação oficial do GitHub Pages afirma que o serviço não se destina nem é permitido como alojamento gratuito para sites principalmente dirigidos a facilitar transacções comerciais ou a funcionar como SaaS. O MOZ SALÕES tem directório, pedidos de atendimento e funcionalidades comerciais. Por isso, deve ser planeada uma migração do frontend para um alojamento apropriado, em vez de assumir que GitHub Pages será a solução de produção definitiva.

**Migração proposta, sem alterar o backend:**

1. Criar projecto Cloudflare Pages ligado ao mesmo repositório GitHub.
2. Publicar uma pré-visualização e testar páginas, rotas, imagens, PWA, SEO e links de autenticação.
3. Configurar as mesmas variáveis públicas necessárias, sem expor segredos.
4. Confirmar domínio/URL e actualizar cuidadosamente os Redirect URLs do Supabase Auth.
5. Testar login, logout, marcações, notificações e páginas públicas em Android/iPhone.
6. Só depois mudar o endereço principal e manter um plano de rollback.

Não alterar o Supabase nem desligar o endereço actual durante os testes.

## 4. Como esticar as quotas sem degradar a experiência

### Imagens
- Redimensionar e comprimir no dispositivo antes do upload.
- Preferir WebP quando suportado e manter fallback adequado.
- Limitar dimensões e tamanho máximo por imagem.
- Gerar thumbnails apenas quando necessário; evitar duplicar originais e versões sem uso.
- Usar lazy loading, decoding assíncrono e imagens responsivas.
- Não pré-carregar galerias inteiras; carregar a imagem ampliada apenas quando a pessoa a abre.
- Manter as fotografias reais do profissional separadas das imagens ilustrativas.

### Base de dados
- Seleccionar apenas colunas necessárias, paginar listas e limitar resultados.
- Criar índices apenas após observar consultas reais e verificar planos de execução.
- Não usar Realtime para transmitir todo o directório quando basta actualizar marcações e notificações.
- Evitar contadores que consultem toda a tabela em cada carregamento.
- Arquivar ou expirar dados temporários com regras claras e sem apagar histórico necessário.
- Nunca colocar dados privados de clientes ou profissionais em caches públicas.

### Rede móvel e PWA
- Manter a pesquisa textual e os perfis leves.
- Não iniciar vídeos automaticamente.
- Mostrar placeholders e estados de carregamento claros.
- Não guardar respostas privadas do Supabase na cache offline.
- Usar fallback quando uma imagem, mapa ou serviço externo falhar.
- Testar em rede lenta e ecrãs pequenos.

### Mapas
- Carregar o mapa apenas quando a pessoa abre a secção de localização.
- Mostrar endereço/bairro em texto mesmo se o mapa falhar.
- Não pré-descarregar tiles para utilização offline de servidores públicos.
- Manter o fornecedor de tiles configurável e a atribuição visível.

## 5. O que podemos oferecer sem comprar serviços

Estas funções podem começar com o frontend actual, tabelas existentes e lógica simples:

1. Pesquisa por serviço, preço, província, bairro e modalidade.
2. Portefólios, galeria ampliável e imagens optimizadas.
3. Cartão digital e QR Code gerado no navegador.
4. Lista de favoritos e estilos guardados na conta.
5. Pedido de orçamento e contacto directo.
6. Preciso Agora, usando filtros existentes e sem prometer disponibilidade não confirmada.
7. Vagas publicadas manualmente, com aviso de que a confirmação depende do profissional.
8. Criador de cartazes no navegador, com exportação local.
9. Centro de Ajuda com perguntas e respostas pesquisáveis.
10. Área de formação com conteúdos estáticos e materiais descarregáveis.
11. Catálogo de fornecedores com contacto directo, depois de a moderação e RLS estarem seguros.
12. Painel de oportunidades para profissionais, com informação agregada e sem expor dados pessoais.

## 6. O que não devemos prometer como ilimitado

- **Supabase Free:** tem quotas de base de dados, armazenamento, transferência, Realtime e funções; projectos podem pausar por inactividade.
- **GitHub Pages:** tem limites publicados e restrições de utilização para serviços comerciais/SaaS.
- **Cloudflare Workers:** o plano Free tem limite diário de pedidos dinâmicos; não confundir com ficheiros estáticos gratuitos.
- **Cloudflare R2:** a quota gratuita é generosa, mas não é armazenamento infinito.
- **OpenStreetMap:** os dados são abertos; os servidores públicos de tiles não são um serviço de tiles ilimitado nem têm SLA.
- **Email, SMS, WhatsApp e IA:** não assumir que envio em volume ou automação são gratuitos. Não automatizar mensagens em massa.

## 7. Patrocinadores, compradores e parceiros

Criar oportunidades de patrocínio com entregáveis reais, sem vender números inventados:

- **Marcas de produtos capilares:** campanhas educativas, demonstrações e colecções patrocinadas.
- **Distribuidores e fornecedores:** catálogo de materiais, contacto directo e campanhas claramente identificadas.
- **Operadores de telecomunicações:** apoio a conectividade, dados móveis, inclusão digital e divulgação.
- **Bancos e carteiras móveis:** educação financeira para pequenos negócios; qualquer integração transaccional só com acordo e testes.
- **Escolas e academias:** formação, bolsas, workshops e oportunidades para aprendizes.
- **Fabricantes de equipamentos:** demonstrações, guias de utilização e apoio a salões iniciantes.
- **Investidores e compradores estratégicos:** acesso a documentação do produto, métricas agregadas verificáveis, demonstração e plano de crescimento — nunca dados pessoais de clientes.

Cada proposta deve indicar: público pretendido, formato, duração, entregável, custo ou apoio solicitado, método de medição e identificação de conteúdo patrocinado. Não garantir alcance, vendas ou número de utilizadores sem dados comprovados.

## 8. Métricas de crescimento que devemos medir

Começar com contagens agregadas e minimizadas:

- perfis públicos consultados;
- pesquisas sem resultados;
- pedidos de contacto iniciados;
- pedidos de marcação enviados e aceites;
- profissionais activos por província/categoria;
- percentagem de perfis com fotografias e preços actualizados;
- tempo de carregamento e falhas de imagem;
- pedidos de apoio e tempo de resolução.

Aplicar limiares mínimos antes de publicar dados por zona/categoria, para evitar identificar pessoas ou negócios com poucos registos. Patrocinadores recebem apenas relatórios agregados e nunca listas de clientes, contactos, histórico individual ou dados de localização precisa.

## 9. Sequência de execução

### Fase 1 — proteger o que já existe
- Concluir a integração e os testes das melhorias do portefólio.
- Rever a PR da MOZ Loja: moderação administrativa confiável, edição de anúncios aprovados, validação de contactos, imagens e políticas RLS.
- Não aplicar SQL proposto sem teste em staging e auditoria de segurança.

### Fase 2 — alojamento e desempenho
- Testar Cloudflare Pages em paralelo com GitHub Pages.
- Medir peso das páginas e imagens em rede móvel.
- Activar métricas agregadas e privacidade por defeito.
- Preparar plano de rollback e actualizar Auth Redirect URLs apenas após validar o novo endereço.

### Fase 3 — funções sem novos custos recorrentes
- QR profissional, cartão digital, favoritos/estilos guardados, criador de cartazes, centro de ajuda e páginas educativas.
- Melhorias de descoberta e pedidos de orçamento com os dados e permissões já existentes.

### Fase 4 — parceiros e escala
- Relatórios agregados verificáveis.
- Campanhas patrocinadas identificadas.
- Avaliar R2 ou outro fornecedor apenas quando métricas mostrarem que a quota actual é insuficiente.
- Só considerar serviços pagos quando existir financiamento, acordo ou receita que cubra o custo.

## 10. Fontes oficiais consultadas

- GitHub Pages — limites e restrições: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- Supabase — preços e quotas: https://supabase.com/pricing
- Supabase — largura de banda e egress: https://supabase.com/docs/guides/storage/serving/bandwidth
- Cloudflare Pages — limites: https://developers.cloudflare.com/pages/platform/limits/
- Cloudflare Workers — limites Free: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare Workers Static Assets — pedidos estáticos: https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
- Cloudflare R2 — preços e camada gratuita: https://developers.cloudflare.com/r2/pricing/
- Cloudflare Images — transformações gratuitas: https://developers.cloudflare.com/images/pricing/
- Cloudflare Web Analytics — privacidade e métricas: https://developers.cloudflare.com/web-analytics/
- OpenStreetMap — política de utilização de tiles: https://operations.osmfoundation.org/policies/tiles/

**Nota:** quotas, preços e termos podem mudar. Reconfirmar os documentos oficiais antes de activar serviços ou planear capacidade. A quota gratuita não constitui garantia de disponibilidade, SLA ou crescimento ilimitado.
