# Notificações e propostas de horário — MOZ SALÕES

## O que esta revisão acrescenta
- Centro de notificações visualmente destacado, sem contadores de mensagens por ler.
- Arquivo local por conta para consultar notificações já sincronizadas quando o dispositivo está offline.
- Service Worker preparado para apresentar notificações Web Push recebidas com a aplicação fechada.
- Registo autenticado de subscrições por dispositivo através de `manage-push-subscription`.
- Propostas de novo horário: o proprietário sugere data/hora; o cliente aceita ou rejeita; a marcação só passa a aceite depois da resposta afirmativa.
- Notificações persistentes para pedido enviado, nova marcação, aceitação, recusa e proposta de novo horário.

## Limites importantes
- Offline permite consultar avisos que já foram sincronizados. Um aviso novo criado no servidor só pode chegar ao telemóvel quando o dispositivo tiver Internet.
- A entrega push requer permissão do utilizador, suporte do navegador/dispositivo, Service Worker activo, chave pública VAPID de produção no ficheiro público e funções/webhooks de produção configurados.
- O ficheiro `push-config.js` está intencionalmente sem chave pública. Não foi reutilizada a chave VAPID do ambiente de staging.
- Nenhuma chave privada VAPID, service-role key ou segredo de webhook deve ser colocado no GitHub ou no JavaScript do navegador.

## Publicação
Esta alteração está numa branch de desenvolvimento. Não publicar a migration nem as Edge Functions antes de confirmar o esquema e as permissões da base de dados de produção e executar os testes ponta a ponta com contas distintas de cliente e proprietário.

## Testes obrigatórios antes de activar
1. Cliente envia pedido; cliente e proprietário recebem o aviso correcto.
2. Proprietário aceita; cliente recebe a confirmação.
3. Proprietário recusa; cliente recebe a recusa.
4. Proprietário propõe outra data/hora; cliente aceita e a marcação fica confirmada no novo horário.
5. Cliente rejeita a proposta; a marcação não fica confirmada.
6. Cliente A não consegue ler notificações nem marcações de Cliente B; proprietário A não consegue aceder aos dados do proprietário B.
7. Notificações sincronizadas permanecem disponíveis offline e voltam a sincronizar após reconexão.
8. Push testado em Android/Chrome, iOS/Safari instalado no ecrã principal quando suportado e desktop, com app aberta, em segundo plano e fechada.
9. Logout e troca de conta no mesmo dispositivo não deixam subscrições activas na conta anterior.
