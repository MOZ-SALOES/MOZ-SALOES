# Promoções temporárias por salão

## O que a funcionalidade oferece

- Cada proprietário cria campanhas para um dos seus próprios perfis.
- Pode escolher um serviço específico ou aplicar a oferta ao perfil inteiro.
- Define título, texto público, tipo/valor da oferta, código, condições, limite opcional de utilizações, início e fim.
- Pode editar, pausar, reactivar e apagar as próprias campanhas.
- A oferta só aparece publicamente quando o perfil está activo, a campanha está activa, o prazo decorre e o limite de utilizações ainda não foi atingido.
- O cartão público apresenta prazo, tempo decorrido, código, condições e atalhos para WhatsApp ou marcação. Quando há serviço seleccionado, o formulário de marcação abre com esse serviço pré-seleccionado.
- O Radar de Promoções reúne as ofertas activas e permite pesquisar por nome, salão, serviço e província.

## Acompanhamento

A tabela `promotion_events` regista apenas eventos técnicos: visualização (limitada a uma por navegador/dispositivo por dia), cópia de código/interesse, abertura do WhatsApp, início de marcação e utilização confirmada pelo salão.

Os números de visualizações e cliques são aproximações de interacção, não pessoas únicas, vendas ou marcações concluídas. O proprietário pode registar uma utilização confirmada; a contagem é incrementada por RPC transaccional, com limite máximo respeitado. Não recolhemos IP, nome, telefone ou identidade do visitante para estas métricas.

## Segurança

- RLS continua activo nas tabelas.
- Proprietários só podem criar/ler/editar/apagar promoções ligadas a salões que lhes pertencem.
- O proprietário só pode usar `funded_by = 'salon'`; campanhas da plataforma continuam sob controlo administrativo.
- Visitantes só podem consultar promoções activas dentro do prazo, ligadas a perfis publicados e não esgotadas.
- Eventos públicos só aceitam os tipos permitidos e apenas para campanhas válidas.
- A contagem de utilizações não pode ser alterada directamente pelo navegador. A função `register_promotion_redemption` valida o proprietário e actualiza a contagem numa transacção.
- Sem service_role no frontend, sem pagamentos, sem novas integrações pagas.

## Activação da base de dados

A alteração de interface está preparada para degradar com segurança enquanto os novos campos ainda não existirem: o directório continua a carregar e a área de promoções informa que aguarda activação técnica.

A migração `20261205120000_owner_managed_salon_promotions.sql` deve ser aplicada ao projecto de produção `wxwbxvvjsgmsrukdfmzq` antes de activar a gestão. O workflow de migrações deste repositório já bloqueia a aplicação automática enquanto cinco fontes históricas não recuperadas continuarem ausentes. Não contornar esse bloqueio, não executar ficheiros de recuperação e não alterar o histórico remoto para forçar a migração. Aplicar apenas depois de revisão da migração e verificação do schema; depois testar RLS com proprietário, visitante anónimo e administrador.

## Oportunidade para parceiros

O Radar de Promoções pode suportar, numa fase posterior e contratual, campanhas patrocinadas de marcas de produtos capilares, cosméticos, unhas, formação e conectividade. Qualquer campanha paga deverá estar identificada como patrocinada, ter período e contrapartidas claros e nunca ser misturada com a ordenação orgânica. Não há patrocínios activos nem receitas presumidas nesta implementação.
