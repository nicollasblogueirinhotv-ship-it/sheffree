# Sheffree: como colocar no ar (grátis)

Extraia os 4 arquivos ZIP dentro da MESMA pasta. Faça os passos na ordem.

## 1. Hospedar no GitHub Pages
1. Crie uma conta em github.com e um repositório PÚBLICO chamado `sheffree`.
2. "Add file" > "Upload files": envie todos os arquivos da pasta e toque em "Commit changes". Se falhar, envie em grupos menores.
3. Settings > Pages > Source: "Deploy from a branch", branch `main`, pasta `/ (root)` > Save.
4. Em alguns minutos o site abre em: https://SEU-USUARIO.github.io/sheffree/
   O painel é: https://SEU-USUARIO.github.io/sheffree/painel.html

## 2. Criar o banco no Supabase
1. Em supabase.com, crie uma conta e um projeto (plano Free).
2. Abra `setup.sql` e troque `SEU_EMAIL@gmail.com` pelo seu Gmail (tudo minúsculo).
3. No Supabase: SQL Editor > cole o arquivo inteiro > Run. Rode uma única vez.
4. Authentication > URL Configuration:
   - Site URL: https://SEU-USUARIO.github.io/sheffree/
   - Redirect URLs: adicione o endereço do site e o do painel.html.

## 3. Login com Google
1. Em console.cloud.google.com crie um projeto.
2. "Google Auth Platform": preencha o nome do app e seu e-mail, público "Externo".
   Depois PUBLIQUE o app (em "Audience"); em modo de teste só entram os e-mails que você cadastrar.
3. Clients > Create client > "Web application".
   - Authorized JavaScript origins: https://SEU-USUARIO.github.io
   - Authorized redirect URIs: a "Callback URL" que aparece no Supabase em Authentication > Sign In / Providers > Google.
4. Copie Client ID e Client Secret para essa tela do Supabase e ative o Google.
5. Em Providers, DESATIVE o login por "Email".

## 4. Ligar o site ao banco
1. No Supabase, em Project Settings > API Keys, copie a URL do projeto e a chave "publishable" (ou "anon").
2. No GitHub, abra `config.js` > editar > cole os dois valores entre as aspas > Commit.
   NUNCA use a chave "secret" / "service_role".

## Teste final
- Entre no site com outra conta Google e envie uma partitura: ela deve ficar "pendente".
- Abra o painel.html com o SEU Gmail, aprove e recarregue o site.

## Limites do plano grátis
- Supabase: 1 GB de arquivos e 5 GB de tráfego por mês; o projeto pausa após 1 semana sem uso (reative no painel do Supabase).
- Você é responsável pelo que aprovar: recuse partituras protegidas por direitos autorais.
