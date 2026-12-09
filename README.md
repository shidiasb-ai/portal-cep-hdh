# Portal da Comissão de Ética em Pesquisa — HDH

Portal institucional com área pública e painel administrativo, construído em HTML/CSS/JavaScript e integrado ao Supabase.

## Infraestrutura
- Repositório público: https://github.com/shidiasb-ai/portal-cep-hdh
- Supabase: https://supabase.com/dashboard/project/rpygqsrrsqjiarrgvugg
- Banco: `cep_submissions`, `cep_app_state`, `cep_public_content`, `cep_records`.
- RLS ativada nas tabelas. A área administrativa exige sessão Supabase e `app_metadata.cep_role = admin`.
- O envio público usa a RPC `submit_cep_request`, que valida campos e limita a cinco solicitações por e-mail em 24 horas.
- A consulta pública exige protocolo e e-mail e retorna apenas situação e data.

## Publicação pelo GitHub Pages
O workflow `.github/workflows/deploy-pages.yml` está no repositório e tenta publicar automaticamente a cada push na branch `main`.

1. No GitHub, abra **Settings → Pages**.
2. Em **Build and deployment → Source**, selecione **GitHub Actions**.
3. Abra **Actions** e confira a execução do workflow “Deploy portal CEP HDH”.
4. Depois de uma execução bem-sucedida, a URL estará em **Settings → Pages**. Para este repositório, o endereço esperado é https://shidiasb-ai.github.io/portal-cep-hdh/.

## Configuração obrigatória no Supabase Auth
Em **Authentication → URL Configuration**:
1. Defina o endereço publicado como **Site URL**.
2. Inclua o endereço publicado em **Redirect URLs**.
3. Verifique que o provedor Email está habilitado e que a entrega de e-mails funciona. Para uso institucional, configure SMTP próprio.
4. O primeiro login é por link mágico enviado para `shi.dias.b@gmail.com`. Após a confirmação do e-mail, o trigger atribui `cep_role=admin`.

## Limitações e segurança antes de uso institucional
- A chave publishable aparece no frontend; isso é esperado. Nunca publique `service_role`, chaves secretas ou senhas.
- A consulta pública exige protocolo e e-mail, mas não substitui CAPTCHA ou proteção avançada contra automação.
- Upload público de anexos está desativado temporariamente.
- A exibição pública de documentos, eventos e produção científica ainda precisa ser conectada ao conteúdo publicado no banco.
- Cadastros auxiliares e arquivos anexados em algumas telas do painel ainda precisam de migração para armazenamento estruturado; o estado geral usa JSON na tabela `cep_app_state`.
- Não inserir prontuários, dados clínicos identificáveis ou outros dados pessoais sensíveis sem avaliação institucional de privacidade, segurança e base legal.
- Este portal não substitui a tramitação ou a aprovação ética pelo CEP/CONEP ou pelas instâncias competentes.

O projeto está publicado no GitHub, mas só deve ser considerado disponível ao público depois de habilitar o GitHub Pages, configurar os redirecionamentos do Supabase Auth e testar os fluxos de envio e acesso.
