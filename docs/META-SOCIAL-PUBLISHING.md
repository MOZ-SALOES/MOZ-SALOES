# Publicação automática Meta no MOZ DIVULGA

## Estado actual

A base técnica está preparada e as três Edge Functions foram implantadas apenas no MOZ-SALOES-STAGING. O painel do MOZ DIVULGA permanece oculto até a flag `window.MOZ_META_SOCIAL_ENABLED` ser activada e existirem todas as credenciais e a configuração explícita da aplicação Meta. A produção não foi alterada.

## Segredos do backend

Configurar exclusivamente como Edge Function secrets:

- `META_APP_ID`: ID da aplicação Meta.
- `META_APP_SECRET`: segredo da aplicação Meta.
- `META_REDIRECT_URI`: URL exacto da função `meta-oauth-callback` no projecto Supabase em uso.
- `MOZ_META_TOKEN_ENCRYPTION_KEY`: chave aleatória de 32 bytes codificada em Base64 (AES-256-GCM).
- `META_GRAPH_API_VERSION`: opcional; por omissão `v27.0`.
- `MOZ_SITE_URL`: opcional; por omissão `https://moz-saloes.github.io/MOZ-SALOES`.

Nunca colocar estes valores em HTML, JavaScript do browser, GitHub, mensagens ou tabelas acessíveis ao cliente.

## Configuração na Meta

1. Criar/seleccionar uma Meta App e activar o produto de Facebook Login.
2. Registar exactamente o `META_REDIRECT_URI` em Valid OAuth Redirect URIs.
3. Solicitar permissões `pages_show_list`, `pages_manage_posts`, `pages_read_engagement`, `instagram_basic` e `instagram_content_publish`.
4. A Página deve atribuir ao utilizador a tarefa `CREATE_CONTENT` ou `MANAGE`.
5. Para Instagram, usar uma conta profissional Business/Creator ligada à Página Facebook.
6. Concluir App Review e Advanced Access antes de disponibilizar a integração a utilizadores externos.

## Segurança e funcionamento

- OAuth usa state aleatório, hash guardado no servidor, expiração de 10 minutos e utilização única.
- Tokens de Página são cifrados com AES-256-GCM; o browser nunca recebe tokens.
- O callback só aceita Pages com tarefa de publicação.
- Os ficheiros são carregados para um bucket privado e partilhados com a Meta por URL assinado temporário.
- Facebook e Instagram têm estados independentes. Uma falha num destino não desfaz o outro.
- A chave idempotente é validada no servidor sobre imagem, legenda e Página; repetir a operação não duplica uma publicação já concluída.
- Respostas ambíguas do fornecedor ficam em estado `processing` e não são repetidas automaticamente, para evitar publicações duplicadas; exigem reconciliação manual.
- O utilizador escolhe os destinos e confirma cada publicação. Ligar uma conta não publica automaticamente.
- O histórico por destino é guardado no servidor e pode ser consultado pelo site e pela aplicação.
- Tokens expirados passam a `reconnect_required`; o utilizador pode desligar a Página sem apagar o histórico.
- O Estado do WhatsApp continua a usar partilha assistida; não é declarado como publicação automática.

## Limitações

Sem uma Meta App configurada e permissões aprovadas, não é possível testar a publicação real. A integração não suporta perfis pessoais do Facebook nem contas pessoais do Instagram. A aplicação Meta pode exigir análise, verificação empresarial e permissões avançadas.
