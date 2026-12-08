# Contribuir para o MOZ SALÕES

Obrigado pelo interesse em desenvolver tecnologia com impacto económico e social em Moçambique. Aceitamos propostas de código, design, acessibilidade, documentação, testes, investigação e validação com utilizadores.

## Antes de começar

1. Consulta [MOZ LABORATÓRIO](./moz-laboratorio.html) e escolhe um problema concreto.
2. Lê o [portal técnico](./desenvolvedores.html) e a documentação em `docs/`.
3. Abre uma Issue para explicar o problema, a solução proposta, os utilizadores afectados e os critérios de aceitação.
4. Aguarda alinhamento antes de começar alterações grandes ou mudanças de arquitectura.

## Preparar o ambiente

- Requer Node.js compatível com o workflow de CI.
- Instala as dependências de desenvolvimento com `npm install`.
- Instala Chromium para Playwright com `npx playwright install --with-deps chromium`.
- Executa os testes com `npm run test:e2e`.

O produto é maioritariamente HTML, CSS e JavaScript sem etapa de compilação. Não introduzas frameworks ou dependências pesadas sem justificar o benefício e o custo de manutenção.

## Fluxo de contribuição

1. Cria uma branch descritiva a partir de `main`.
2. Mantém cada Pull Request focado e com alterações pequenas.
3. Inclui testes para comportamentos novos e regressões corrigidas.
4. Testa Desktop e Mobile; verifica acessibilidade, erros de consola, navegação e modo offline quando aplicável.
5. Actualiza documentação, sitemap e shell offline quando adicionares páginas.
6. Abre um Pull Request com problema, solução, riscos, testes executados e limitações conhecidas.
7. Não faças merge nem publiques alterações que não passaram as verificações obrigatórias.

## Regras de segurança e dados

- Nunca coloques passwords, tokens, chaves secretas ou credenciais em código, Issues, screenshots ou commits.
- Nunca uses a chave Supabase `service_role` no navegador.
- Não testes contra a base de dados de produção sem autorização explícita e plano de segurança.
- Usa dados fictícios em testes e demonstrações.
- Preserva RLS, isolamento por conta, consentimento e minimização de dados.
- Não recolhas nem exportes dados pessoais para fins de demonstração ou patrocínio.
- Não introduzas APIs, serviços ou dependências pagos sem avaliação e aprovação.
- Não adiciones pagamentos, carteiras ou comissões dentro da plataforma.

## Qualidade e transparência

- Não declares uma funcionalidade pronta se for apenas protótipo.
- Não inventes métricas, utilizadores, parceiros, resultados ou financiamento.
- Explica limitações e dependências externas.
- Uma contribuição só é considerada integrada depois de revista, aprovada e incorporada em `main`.

## Reconhecimento

Contribuições aceites podem ser reconhecidas no histórico público do GitHub e em materiais de comunidade, de acordo com a contribuição efectivamente realizada. Reconhecimento não significa emprego, remuneração, bolsa ou participação societária.

## Contacto

Para propostas de colaboração que não sejam alterações de código, usa o contacto institucional publicado em MOZ SALÕES ou abre uma Issue pública sem incluir dados pessoais ou informação confidencial.
