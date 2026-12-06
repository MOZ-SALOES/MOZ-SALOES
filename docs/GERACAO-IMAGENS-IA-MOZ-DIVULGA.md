# Geração de fotografias IA no MOZ DIVULGA

## Estado

O código está preparado, mas a geração fica invisível até a flag `window.MOZ_AI_IMAGE_ENABLED` ser activada no site e a Edge Function confirmar que existe uma chave de fornecedor e que o utilizador autenticado possui um salão activo. Nenhuma chave é colocada no HTML ou no JavaScript do browser.

## Configuração do backend

Adicionar como segredo no projecto Supabase (nunca no GitHub):

- `OPENAI_API_KEY`: chave de API da conta que vai pagar as gerações.
- `MOZ_AI_IMAGE_ENABLED=true`: activação explícita da funcionalidade; sem esta variável, a interface permanece oculta mesmo que a chave exista.
- `MOZ_IMAGE_MODEL`: opcional; por omissão `gpt-image-2`.
- `MOZ_AI_USER_DAILY_LIMIT`: opcional; por omissão 3 gerações por utilizador/dia.
- `MOZ_AI_GLOBAL_DAILY_LIMIT`: opcional; por omissão 50 gerações globais/dia.

A quota é reservada atomicamente no PostgreSQL. Se o fornecedor falhar, a reserva é libertada. Não são guardados prompts nem imagens geradas na tabela de quotas.

## Fluxo

1. O proprietário autenticado abre o MOZ DIVULGA.
2. A interface consulta a Edge Function; se não houver chave ou salão activo, o painel de IA permanece oculto.
3. O servidor valida a sessão e a propriedade do salão, reserva a quota e chama o fornecedor.
4. A imagem WebP é devolvida ao browser e usada apenas como fundo do cartaz.
5. Só é enviada para o bucket público quando o proprietário confirma a publicação no perfil.

## Custo e disponibilidade

A API de geração de imagens não deve ser anunciada como gratuita ou ilimitada. A utilização de GPT Image pode exigir verificação da organização da API. O custo varia com qualidade e resolução; confirmar a estimativa no [guia oficial de geração de imagens](https://developers.openai.com/api/docs/guides/image-generation) e na [página de preços](https://platform.openai.com/pricing). O modo manual e o carregamento de fotografias continuam gratuitos e disponíveis mesmo sem a chave de IA. Antes de activar a chave em produção, definir orçamento e alertas na conta do fornecedor.
