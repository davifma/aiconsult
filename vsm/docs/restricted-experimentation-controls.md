# Controles Provisórios da Experimentação Online Restrita (`T149` / `NFR-017F`)

**Atualizado:** 2026-12-12  
**Status de aprovação humana:** **AGUARDANDO APROVAÇÃO EXPLÍCITA DO RESPONSÁVEL PELO PRODUTO ANTES DE LIBERAR ACESSO (`T150`).**  
**Base normativa:** Constituição VSM `1.4.0` (Princípios V, XVII, XIX, XX, XXI), `spec.md` (`NFR-017F`), `deployment.md` (`ADR-10`).

> Este documento estabelece os **8 controles obrigatórios aprovados em `NFR-017F`** para a modalidade **Experimentação Online Restrita** no ambiente online definitivo. Ele **não dispensa nem substitui** nenhuma obrigação constitucional, legal ou pré-comercial definitiva (`T092–T105`, `T115–T116`, `T119–T120`, `T121`, `T126`, `T141`, `DP-001`, `DP-002`, `DP-003`).

---

## 1. Matriz dos 8 controles obrigatórios (`NFR-017F`)

| # | Controle obrigatório (`NFR-017F`) | Mecanismo técnico / operacional vigente | Verificação antes de `T150` |
|---|---|---|---|
| 1 | **Participação exclusiva de pessoas autorizadas do desenvolvimento** | Acesso fechado por convite individual (`Entrega 4.1`/`4.1A`), cadastro espontâneo bloqueado após bootstrap (`setup_available=false`), lista nominal mantida pelo responsável pelo produto fora do repositório. | Conferência da lista nominal de participantes autorizados. |
| 2 | **Contas individuais e revogáveis** | Cada participante usa e-mail/senha individuais via Supabase Auth (sem contas compartilhadas). Revogação imediata e exclusão completa operáveis via procedimento verificável/auditável na Seção 3 até a chegada da UI de desativação (`Entrega 4.2C`). | Teste/conferência do procedimento de revogação e exclusão (Seção 3). |
| 3 | **Clientes e jornadas 100% fictícios** | Regra explícita comunicada a todos os participantes: cadastrar exclusivamente clientes e jornadas fictícios (ex.: prefixo `Sintético` / `Fictício`). | Confirmação de ciência dos participantes autorizados. |
| 4 | **Ausência de dados comerciais sensíveis** | Proibido inserir dados de clientes reais, propostas, contratos, segredos empresariais ou dados pessoais de terceiros. | Confirmação de ciência e inspeção periódica. |
| 5 | **Política provisória de retenção aprovada antes da liberação do acesso** | Definida na **Seção 2** abaixo, por categoria e finalidade, sujeita à aprovação formal explícita do responsável antes de `T150`. | **Aprovação humana explícita pendente (Seção 2).** |
| 6 | **Procedimento seguro, verificável e auditável de exclusão completa de contas** | Script SQL transacional [revoke_or_delete_restricted_account.sql](../scripts/publication/revoke_or_delete_restricted_account.sql) + remoção no Supabase Auth + registro de auditoria sem PII (Seção 3). | Revisão do script e validação em ambiente sintético sem resíduos. |
| 7 | **Proteção dos dados pessoais mínimos dos participantes** | TLS/HTTPS gerenciado (Cloudflare Pages + Northflank), RLS ativa em todas as tabelas expostas, `token_hash` protegido sem `SELECT` direto (`H2`), CORS estrito sem `*` + headers defensivos (`T111` A), `no-referrer` (`M2`), redação automática de tokens/chaves/senhas/e-mails em logs (`T038` A), secret scan em CI (`T084`) e confirmação de e-mail ativa no Supabase online (`M3`). | `VSM CI` verde + `smoke_online.py` (`T148`) + conferência de `Confirm email = ON` (`T146`). |
| 8 | **Proibição expressa de abertura comercial** | `Developer Sandbox` + Supabase Free + ausência dos gates definitivos bloqueiam comercialização (`check_free_limits.py` falha se `commercial_opening_authorized=true`). | Gate `T117` Parcela A + aceite explícito restrito em `T150`. |

---

## 2. Política Provisória de Retenção (para aprovação humana explícita)

Aplicável **exclusivamente** à fase de **Experimentação Online Restrita** (equipe de desenvolvimento, dados fictícios de negócio):

| Categoria de dado | Dados mínimos incluídos | Finalidade exclusiva | Prazo provisório de retenção | Mecanismo de descarte |
|---|---|---|---|---|
| **Conta e identidade do participante autorizado** | `auth.users` (e-mail, credencial), `public.identity` (e-mail, nome exibido), `user_locale_preference`, `consultant_registration`, `inclusion_permission` | Autenticação segura, controle de acesso individual e revogação | Enquanto durar a participação autorizada; **exclusão em até 7 dias corridos** após solicitação do participante, revogação da participação ou encerramento da experimentação restrita (o que ocorrer primeiro) | Procedimento completo da Seção 3 (PostgreSQL + Supabase Auth) |
| **Convites individuais de plataforma** | `public.platform_invitation` (e-mail normalizado, emissor, situação, timestamps — nunca token bruto) | Controlar ingresso fechado sem cadastro espontâneo | Durante a experimentação restrita; revogação imediata se não aceito e **expurgo em até 7 dias corridos** após solicitação do titular ou encerramento da fase | Revogação via UI / remoção no script da Seção 3 |
| **Clientes e jornadas fictícios** | `public.client`, `client_consultant`, `journey`, `participation` (exclusivamente fictícios) | Validação funcional colaborativa pela equipe de desenvolvimento | Durante a experimentação restrita; sem dados pessoais de terceiros | Remoção controlada autorizada pelo responsável ao final da fase ou migração limpa |
| **Logs operacionais do backend** | `stdout`/`stderr` redigidos automaticamente por `T038` Parcela A (sem tokens `Bearer`, JWTs, senhas, chaves, `bootstrap_code`, `invitation_token` ou e-mails) | Diagnóstico operacional e disponibilidade | Retenção padrão efêmera do painel Northflank Sandbox (sem armazenamento persistente dedicado) | Rotação automática da plataforma |

> **Condição de validade:** Esta política é **estritamente provisória** para a Experimentação Online Restrita. Antes de qualquer abertura a usuários reais externos ou comercialização, será obrigatoriamente substituída pela política central definitiva e automatizada (`T104`, `T105`, `T114`, `T115`, `T128`).

---

## 3. Procedimento seguro, verificável e auditável de revogação e exclusão completa de contas

Enquanto a interface de desativação (`4.2C`) e a exclusão automatizada nos 5 estados (`US9` / `T092–T102`) não estiverem implementadas, a revogação imediata ou exclusão completa de qualquer conta de participante na Experimentação Online Restrita segue este procedimento obrigatório:

### Passo 1 — Identificar o participante e verificar continuidade (sem expor PII no registro final)
1. No painel **Supabase → Authentication → Users**, localize o usuário alvo e anote exclusivamente o **`user_id` (UUID `auth_subject`)**.
2. Confirme que não se trata do único consultor ativo com permissão de inclusão (se for o último titular, conceda/substitua o consultor responsável antes da exclusão).

### Passo 2 — Revogar acesso imediato e limpar dados no PostgreSQL (transação atômica verificável)
Execute o script [revoke_or_delete_restricted_account.sql](../scripts/publication/revoke_or_delete_restricted_account.sql) no SQL Editor do Supabase (ou via `psql` autenticado pelo administrador), substituindo `<TARGET_AUTH_SUBJECT_UUID>` pelo UUID obtido no Passo 1:
- **Modo `revoke` (revogação imediata de acesso)**: desativa `identity`, `consultant_registration` e `inclusion_permission`, revoga convites pendentes emitidos pela conta e desvincula participações ativas;
- **Modo `delete` (exclusão completa da conta)**: além da revogação, remove `user_locale_preference`, vínculos `client_consultant`/`participation`, `inclusion_permission`, `consultant_registration`, convites onde a pessoa é convidada ou emissora (respeitando integridade referencial) e a linha em `public."identity"`, retornando um resumo JSON verificável com contagem de linhas removidas e **zero linhas remanescentes** confirmadas na mesma transação.

### Passo 3 — Excluir credenciais e sessões no Supabase Auth
1. Em **Supabase → Authentication → Users**, selecione o usuário pelo `user_id` e clique em **Delete user** (isso invalida todos os refresh tokens e remove credenciais de `auth.users` e `auth.sessions`).
2. Verifique na aplicação online que tentativas de acesso com a conta ou com tokens anteriores retornam HTTP `401` / login recusado.

### Passo 4 — Evidência auditável (sem PII)
Registre no controle operacional privado do responsável pelo produto:
- Data/hora UTC da execução;
- Operação executada (`revoke` ou `delete`);
- Identificador técnico não pessoal (hash curto ou UUID interno do registro);
- Responsável que autorizou e executou;
- Confirmação de verificação (`remaining_identity_rows = 0`, usuário ausente em `auth.users` e acesso recusado com HTTP `401`).

---

## 4. Obrigações preservadas para futura Abertura Comercial (bloqueio explícito)

A aprovação deste documento **não** libera abertura comercial nem dispensa:
- `DP-001` (envio/reenvio de convites por e-mail ou alternativa formalmente aprovada);
- `DP-002` e `DP-003` (revisão da política de segurança de senhas e clareza das orientações de erro);
- Entregas `4.1B`–`4.3` (`T151`), `US5`–`US10`, retenção central definitiva (`T104`, `T115`), sucessão segura (`T116`, `SUC-01`–`SUC-03`), backups criptografados e teste de não reintrodução (`T119`, `T120`, `T129`–`T131`), WCAG 2.2 AA integral (`T121`), integração real sem mocks (`T126`), `/speckit-converge` (`T141`) e upgrade pago autorizado no Northflank e Supabase.
