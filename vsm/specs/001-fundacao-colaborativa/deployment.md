# Estratégia de ambientes e publicação

## Ambientes

### Desenvolvimento local

- frontend Vite;
- backend FastAPI;
- banco local ou projeto Supabase de desenvolvimento;
- dados sintéticos;
- secrets locais fora do controle de versão;
- migrações versionadas.

### Validação

- banco separado;
- identidade separada;
- convites testáveis sem envio real;
- usuários sintéticos;
- integração CI.

### Publicado

Só deve ser criado após cumprir:

- política central de retenção aprovada;
- procedimento excepcional de sucessão aprovado;
- testes de segurança, cascata e exclusão;
- evidências de recuperação;
- revisão dos limites dos planos gratuitos.

## Publicação planejada

- frontend: Cloudflare Pages;
- backend: Render;
- banco e Auth: Supabase.

Nenhum serviço foi configurado ou contratado nesta etapa.

## CI/CD

GitHub Actions deverá executar:

- lint e build frontend;
- Vitest;
- Pytest;
- Playwright;
- validação de OpenAPI;
- migrações em banco temporário;
- testes RLS;
- secret scanning;
- geração de artefatos de teste.

Publicação automática somente após gates aprovados.

## Variáveis e secrets

- variáveis públicas separadas de secrets;
- credenciais armazenadas em secret manager ou GitHub Actions environments;
- nunca no repositório, frontend ou logs;
- permissões mínimas por ambiente.

## Migrações

- migrations sequenciais e reversíveis quando possível;
- backup/exportação antes de mudança destrutiva;
- testes em banco temporário;
- separação de schema e dados sensíveis.

## Monitoramento

- status da API;
- erros sem dados pessoais;
- latência;
- falhas de login e autorização;
- falhas de exclusão;
- uso dos provedores externos.

## Recuperação e rollback

- rollback de frontend por implantação anterior;
- rollback de backend por deploy anterior;
- migrações reversas planejadas separadamente;
- recuperação de banco baseada em política aprovada e capacidade real do plano;
- nenhuma implementação usa arquivos locais como fonte permanente.

## Backup, exportação e restauração

- backups locais sintéticos e exportações criptografadas devem ser testados antes da publicação;
- restauração em ambiente temporário deve verificar integridade, integridade referencial e RLS;
- dados de contas concluídas devem continuar excluídos ou anonimizados após restauração;
- exportações devem registrar auditoria mínima e proteger o segredo da operação;
- o plano gratuito do Supabase pode não fornecer backup suficiente para produção;
- Render Free não oferece persistência apropriada para dados de recuperação;
- evidência real de backup e restauração é condição posterior à implantação em ambiente de usuários reais.

## Limitações gratuitas

- Supabase Free pode pausar projeto após uma semana de inatividade;
- Supabase Free limita database, egress e armazenamento;
- Render Free hiberna e limita tráfego;
- Render Free não oferece banco persistente adequado;
- Cloudflare Pages Free limita builds e arquivos;
- planos gratuitos não garantem disponibilidade ou backup suficiente para dados reais.

Essas limitações exigem decisão de publicação antes do lançamento.
