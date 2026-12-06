# Recuperação do histórico de migrations

Os cinco ficheiros `20261122-24` e o ficheiro `20261128092929` copiados para `supabase/migrations` são **placeholders documentais sem SQL executável**. O SQL original perdeu-se; o conteúdo de recuperação está em `supabase/recovery/reconstructed/`.

As seis versões foram verificadas na tabela de migrations do projecto de produção e já constam como aplicadas. Os placeholders existem apenas para que o Supabase CLI consiga reconciliar o histórico local com o histórico remoto sem voltar a executar alterações desconhecidas.

**Não usar estes placeholders para criar uma base de dados nova.** Um ambiente novo deve ser provisionado a partir de um snapshot/schema baseline validado, não destes ficheiros. Nunca substituir os comentários por SQL inventado.
