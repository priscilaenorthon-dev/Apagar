# Controle de Vencimentos

Sistema Next.js para rodar na Vercel com Supabase, feito para controlar:

- vencimentos de ASO;
- vencimentos de NR10;
- vencimentos de NR35;
- cadastro de colaboradores;
- cadastro de fornecedores de curso;
- cadastro de fornecedores de ASO;
- envio de e-mail para a clinica responsavel.

## Configurar Supabase

1. Crie um projeto no Supabase.
2. Abra o SQL Editor.
3. Execute o arquivo `supabase/schema.sql`.
4. Copie a URL do projeto e as chaves em Project Settings > API.

## Variaveis de ambiente

Crie `.env.local` para rodar localmente ou configure na Vercel:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anon
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
RESEND_API_KEY=re_xxxxxxxxx
EMAIL_FROM=Vencimentos <notificacoes@seudominio.com>
```

O envio de e-mail usa Resend. O remetente em `EMAIL_FROM` precisa ser um dominio validado no Resend.

## Rodar localmente

```bash
npm install
npm run dev
```

## Deploy na Vercel

1. Envie este projeto para um repositorio Git.
2. Importe o repositorio na Vercel.
3. Configure as variaveis de ambiente acima.
4. Publique.

## Observacao de seguranca

O SQL cria politicas publicas de leitura e escrita para facilitar o MVP. Para producao com dados reais, adicione login e restrinja as policies por usuario/empresa.
