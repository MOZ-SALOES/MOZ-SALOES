# Política de segurança

A segurança, a privacidade e a confiança dos utilizadores do MOZ SALÕES são prioritárias.

## Reportar uma vulnerabilidade

Não publiques detalhes de uma vulnerabilidade explorável, dados pessoais, credenciais ou provas de acesso não autorizado em Issues públicas.

Envia uma descrição privada para **mozdigitalmarket@gmail.com**, incluindo:
- componente afectado e versão/commit, se conhecido;
- passos mínimos para reproduzir, usando apenas contas e dados sob teu controlo;
- impacto potencial e condições necessárias;
- evidência redigida, sem tokens, passwords ou dados de terceiros.

O projecto analisará a comunicação e procurará responder através do contacto fornecido. Não existe actualmente um prazo público de resposta garantido nem um programa de recompensas financeiras anunciado.

## Testes autorizados

- Não ataques, interrompas ou sobrecarregues serviços, contas, APIs ou infraestruturas.
- Não acedas a dados de outros utilizadores, mesmo que uma falha pareça permitir isso.
- Não efectues engenharia social, phishing ou testes físicos.
- Não publiques uma prova de conceito antes de existir oportunidade razoável para investigar e corrigir o problema.
- Não assumas que a ausência de uma resposta autoriza testes adicionais.

## Segredos e dados

Nunca incluas credenciais, tokens, chaves privadas, dados pessoais ou informação confidencial em relatórios públicos. A chave Supabase `service_role` nunca deve estar no frontend.
