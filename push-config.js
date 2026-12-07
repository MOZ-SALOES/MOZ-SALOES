// A chave pública VAPID é obtida em tempo de execução através da Edge Function autenticada
// manage-push-subscription (action: get-config). Este ficheiro nunca armazena chaves.
// A chave privada VAPID e os segredos de webhook permanecem exclusivamente no servidor.
window.MOZ_PUSH_VAPID_PUBLIC_KEY = '';
