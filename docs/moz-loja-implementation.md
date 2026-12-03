# MOZ Loja

Marketplace gratuito de produtos e materiais de beleza. O módulo inclui catálogo público, pesquisa por categoria/província, formulário de submissão autenticada e fila de moderação visível apenas para a conta administrativa confirmada pelo perfil MOZ SALÕES.

## Protecções previstas no esquema

- private.is_admin() é o mecanismo administrativo já utilizado no projecto; não se confia em user_metadata nem num campo de formulário.
- Produtos novos submetidos por vendedores entram sempre como pending.
- Vendedores podem editar dados comerciais, mas não podem aprovar os próprios anúncios nem mudar o estado de moderação.
- Qualquer alteração a campos públicos de um anúncio aprovado volta a colocá-lo em pending para nova revisão.
- A administração pode consultar a fila e aprovar/rejeitar através de políticas RLS e trigger no banco.
- Não há upload de imagens nesta fase; a política de Storage só deve ser criada após definir caminhos por vendedor, limites e validação de conteúdo.

## Estado de implementação

A página e o SQL são uma proposta em revisão. O esquema ainda não foi aplicado em staging nem em produção. O catálogo informa que aguarda o esquema seguro enquanto a tabela não existe. Não activar o módulo antes de validar o SQL em staging com contas customer, owner e admin e confirmar que um vendedor não consegue alterar o estado, ler anúncios privados de outros vendedores ou executar moderação.

Sem pagamentos, comissões ou custos de publicação nesta fase.
