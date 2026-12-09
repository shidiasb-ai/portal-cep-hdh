# Portal da Comissão de Ética em Pesquisa — HDH

Repositório público do Portal da Comissão de Ética em Pesquisa do Hospital Metropolitano Sul Dom Hélder Câmara.

## Infraestrutura
- Supabase project: `rpygqsrrsqjiarrgvugg`
- Região: South America (São Paulo)
- Banco inicial criado com:
  - `cep_submissions`: recebimento de solicitações públicas;
  - `cep_records`: dados internos da gestão;
  - `cep_public_content`: documentos, eventos e produção científica publicados.
- Row Level Security habilitada nas três tabelas. O acesso administrativo exige usuário autenticado com `app_metadata.cep_role = admin`.

## Situação
A infraestrutura inicial do banco foi criada. O arquivo HTML original ainda precisa ser integrado ao Supabase e passar por revisão de segurança antes de ser publicado como aplicação. Não publique credenciais administrativas, chaves secretas ou dados reais de pesquisadores neste repositório.

A chave publishable do Supabase pode ser usada no navegador; a chave secret/service role nunca deve ser incluída no código público.
