# Modelo de dados

> **Princípios XX e XXI (Constituição 1.4.0)**: este modelo representa estritamente a **Camada de Dados** (persistência, integridade, relacionamentos, consistência, segurança e recuperação). **Nenhuma tabela, coluna ou alteração estrutural é proposta exclusivamente para acomodar organização visual ou consolidação de apresentação** (como a listagem principal unificada da tela **Consultores** em `AMB-08`/`AMB-09`). Consolidações contextuais, precedência visual de situação atual, filtros e paginação são atendidos por consultas/projeções sobre as tabelas normalizadas existentes, preservando integralmente os estados armazenados e o histórico.

## Entidades principais

### identity

Representa a identidade individual persistente.

- id UUID, chave primária.
- auth_subject texto único ligado ao provedor de autenticação.
- email texto protegido.
- display_name texto mínimo necessário.
- status ativo, desativado, excluído.
- locale e region.
- timezone.
- created_at, updated_at, deleted_at.

Restrições:

- identity não é perfil Consultoria nem permissão.
- exclusão exige tratamento pelo fluxo de solicitação.

### consultant_registration

Representa o cadastro da pessoa como consultora na plataforma.

- id UUID.
- identity_id único.
- status active, deactivated, deleted (ativo, desativado, excluído).
- created_at, updated_at, deactivated_at, reactivated_at.

Uma pessoa pode permanecer cadastrada sem participação em jornada ou permissão adicional.
A desativação altera exclusivamente o cadastro de consultor (e acessos do perfil Consultoria), preservando `identity`, participações `Governança`/`Operacional`, `Meu perfil` e exclusão de conta (`RD12`, `AMB-06`). A reativação retorna `status` para `active` sem restaurar permissões adicionais nem acessos anteriores (`RD14`, `AMB-01`).

### client

- id UUID.
- name, status.
- created_at, updated_at.

Todo dado sensível deve possuir associação de acesso por autorização.

### journey

- id UUID.
- client_id.
- name, description, status.
- created_by_consultant_id.
- created_at, updated_at.

Participantes de Governança e Operacional não são obrigatórios na criação.

### participation

- id UUID.
- identity_id.
- journey_id.
- profile Consultoria, Governança ou Operacional.
- status pendente, ativa, removida.
- created_at, removed_at.

Restrição única: identidade + jornada + perfil, exceto estados históricos.
A remoção de participação não é revogação de convite.

### permission_grant *(fonte única de verdade — SSOT — das permissões adicionais)*

É a **fonte única de verdade** tanto da titularidade vigente quanto do histórico completo de concessões das duas permissões adicionais independentes (`inclusion_consultants` e `deactivate_consultants`), evitando tabelas concorrentes ou duplicação de estado (`FR-036`, `RD01`–`RD05`, `ADR-12`):

- id UUID.
- grantor_identity_id, nulo exclusivamente para origem inicial ou sucessor independente autorizado.
- grantee_identity_id.
- permission_kind: `inclusion_consultants` ou `deactivate_consultants`.
- status: `active`, `revoked`.
- granted_at, revoked_at.
- cascade_root_grant_id opcional.
- revoked_reason.

Restrições:
- Índice único parcial `(grantee_identity_id, permission_kind) WHERE status = 'active'` (substituindo o índice legado apenas por `grantee_identity_id`): garante no máximo um concedente ativo por consultor **e por permissão**, e titularidade vigente derivada unicamente desta tabela.
- Independência estrita: possuir linha ativa de `inclusion_consultants` não implica `deactivate_consultants`, e vice-versa (sem superadministrador implícito).
- O primeiro titular inicial possui linha ativa de origem (`grantor_identity_id IS NULL`) em ambas (`FR-007-01`, `RD01`); novos consultores não recebem nenhuma automaticamente (`FR-007-02`, `RD02`).
- Preserva histórico completo. Não pode formar ciclo dentro de cada `permission_kind`.
- **Compatibilidade e descontinuação controlada da tabela legada `inclusion_permission`**: não será criada nenhuma terceira tabela (`additional_permission`). Durante a transição (*Expand → Migrate Readers*), todas as consultas de autorização passam a ler **exclusivamente** `permission_grant`, mantendo `inclusion_permission` apenas como projeção passiva de compatibilidade sincronizada internamente (nunca lida para decisão de autorização nem escrita diretamente), até sua conversão em `VIEW` derivada ou remoção em etapa posterior autorizada (*Contract*).

### permission_revocation

- id UUID.
- grant_id.
- permission_kind: `inclusion_consultants` ou `deactivate_consultants`.
- revoked_by_identity_id.
- kind: `manual`, `automatic_cascade`, `consultant_deactivation`, `definitive_availability`, `succession`.
- cascade_root_grant_id opcional.
- created_at.

### consultant_lifecycle_event

Trilha auditável dedicada às operações de desativação, autodesativação e reativação de consultores (`RD06`, `RD13`, `AMB-01`, `AMB-02`, `AMB-05`):

- id UUID.
- actor_identity_id (próprio consultor em `self_deactivated`).
- target_identity_id.
- event_type: `deactivated`, `self_deactivated`, `reactivated`.
- reason texto obrigatório não vazio (justificativa).
- self_permission_loss_acknowledged booleano (quando o operador desativa seu próprio concedente direto/indireto — `AMB-05`).
- effects_summary jsonb seguro (sem credenciais ou PII excessiva: contagens/referências de convites invalidados e permissões/cascatas revogadas).
- occurred_at.

### platform_invitation

- id UUID.
- issuer_identity_id.
- invited_email (normalizado em minúsculas) e invited_identity_id opcional (no aceite).
- token_hash texto único (SHA-256 de 64 caracteres hex; token bruto nunca armazenado).
- invitation_purpose: `standard` (padrão; reservado `exceptional_succession` para US10 após deliberação de `SUC-01`–`SUC-03`).
- link_generation inteiro monotônico `>= 1` (incrementado atomicamente a cada **Gerar novo link** — `FR-031D`).
- last_link_generated_at.
- status: `pending`, `accepted`, `expired`, `revoked`.
- expires_at, created_at, accepted_at, revoked_at.

Restrições:
- Somente o emissor pode consultar detalhes, gerar novo link (exclusivamente se `pending` e dentro da validade) ou revogar manualmente (`AMB-07`, `FR-031`, `FR-031C`, `FR-031D`).
- A geração de novo link substitui atomicamente `token_hash` e incrementa `link_generation` **preservando integralmente `expires_at` original** (nunca prorroga automaticamente a expiração sem autorização explícita — `A5`).
- A operação **Convidar novamente** (`FR-031G`, `FR-031I`, `AMB-10`) **não exige nova tabela nem alteração de schema adicional**: reutiliza `platform_invitation` e o índice único parcial existente `(invited_email) WHERE status = 'pending'`. Dentro de uma única transação PostgreSQL serializada por `pg_advisory_xact_lock` sobre o e-mail normalizado, bloqueia consultor ativo ou desativado (`409`), bloqueia convite pendente ativo de outro emissor sem revelar dados do outro emissor (`409`), revoga apenas eventual convite pendente do próprio emissor e insere o novo convite com nova validade; em caso de falha na nova emissão, o rollback transacional preserva intacto o convite pendente anterior.
- Somente o destinatário legítimo e autenticado pode aceitar (`AC6`).
- Convites `accepted`, `revoked` ou `expired` não podem ser reutilizados nem regenerados; o aceite é imutável (`FR-031F`).

### platform_invitation_event

Histórico imutável do ciclo de vida do convite de plataforma (`FR-031C`, `FR-031D`, `FR-031G`):

- id UUID.
- invitation_id (FK para `platform_invitation`).
- event_type: `issued`, `link_regenerated`, `accepted`, `revoked`, `expired`.
- actor_identity_id opcional (emissor ou destinatário no aceite).
- reason código padronizado opcional (`manual`, `superseded_by_reissue`, `issuer_permission_revoked`, `issuer_deactivated`).
- link_generation inteiro.
- occurred_at.
- Nunca armazena tokens brutos nem hashes recuperáveis (`A5`).

### Projeção contextual de consulta — Diretório unificado de Consultores *(não é tabela persistida — `AMB-08`, `AMB-09`, Princípio XXI)*

A tela unificada **Consultores** (`FR-035C`–`FR-035G`) **não** cria tabela própria nem altera os estados armazenados em `identity`, `consultant_registration`, `platform_invitation`, `permission_grant` ou `consultant_lifecycle_event`. É atendida por consulta/RPC somente leitura na Camada de Dados + orquestração na Camada de Negócio obedecendo estritamente a:

- **Chave única de consolidação**: `identity_id` para pessoas cadastradas como consultoras; `lower(trim(invited_email))` como referência provisória **exclusivamente antes do cadastro** (sem criar linha em `identity` nem associar registros sem vínculo comprovado).
- **Precedência puramente visual da situação atual**: `(1) consultant_active / consultant_deactivated` → `(2) invite_pending` → `(3) invite_revoked / invite_expired` mais recente (sem modificar estados armazenados).
- **Escopo estrito de autorização (`AMB-07`, `AMB-09`)**:
  - Consultor ativo sem permissões adicionais recebe apenas `identity_id`, `display_name` e `current_status` de consultores cadastrados;
  - Convidados ainda não cadastrados e `platform_invitation`/`platform_invitation_event` entram na projeção **exclusivamente** quando `issuer_identity_id = caller` e o operador possui `inclusion_consultants` ativo;
  - `consultant_lifecycle_event` (incluindo `reason`) entra nos detalhes **exclusivamente** quando o operador possui `deactivate_consultants` ativo;
  - `permission_grant`/`permission_revocation` entram nos detalhes **exclusivamente** para o `permission_kind` detido ativamente pelo operador;
  - Contadores (`status_counts`), filtros e paginação (`page`, `page_size`, `total`, `has_more`) operam estritamente sobre o conjunto já autorizado.

### journey_invitation

- id UUID.
- journey_id.
- issuer_identity_id.
- profile Governança ou Operacional.
- invitation_mode individual ou shared.
- approval_mode automatic ou individual_approval.
- validity_start, validity_end.
- status.

Qualquer consultor administrador da jornada pode revogar convites da jornada.

### invitation_request

- id UUID.
- journey_invitation_id.
- identity_id.
- status waiting_approval, approved, rejected.
- submitted_at, resolved_at.
- resolver_identity_id.

Pessoas aguardando aprovação não têm acesso aos dados protegidos.

### account_deletion_request

- id UUID.
- identity_id.
- status received, waiting_succession, processing, recoverable_failure, completed.
- requested_at, confirmed_at, started_at, completed_at.
- failure_state, recovery_version.

Restrição: o fluxo deve ser atômico ou retomável por estado.

### succession

- id UUID.
- permission_kind: `inclusion_consultants` ou `deactivate_consultants` (sucessão independente por permissão adicional — `AMB-04`, `FR-036D`).
- outgoing_identity_id.
- incoming_identity_id.
- exceptional_invitation_id opcional (referência a `platform_invitation` com `invitation_purpose = 'exceptional_succession'`, sujeita às decisões pendentes `SUC-01`–`SUC-03` em US10).
- outgoing_grant_ids afetados.
- status pending, authorized, completed, rejected.
- authorized_at, completed_at.

O sucessor recebe autoridade independente exclusivamente para a permissão sucedida e não é revogado pela exclusão do titular anterior.

### retention_policy

- id UUID.
- category.
- purpose.
- necessity.
- legal_or_business_basis.
- retention_period.
- deletion_condition.
- anonymization_condition.
- exception.
- secure_disposal_procedure.
- approved_at.

Não possui prazo inventado neste modelo.

### audit_event

- id UUID.
- actor_identity_id.
- action.
- target_type, target_id.
- client_id, journey_id quando aplicável.
- result.
- occurred_at.
- privacy-safe details.

Não registra credenciais, tokens ou dados pessoais desnecessários.

### user_locale_preference

- identity_id.
- language.
- region.
- timezone.
- date_format, number_format, currency_format.

## Integridade e isolamento

1. Chaves estrangeiras protegem vínculos.
2. journey sempre pertence a um client.
3. participation sempre referência identity, journey e profile válido.
4. client e journey devem ser incluídos em verificações de autorização.
5. RLS em todas as tabelas expostas.
6. service_role não deve ser usado pelo frontend.
7. operações de concessão, revogação e sucessão devem ser transacionais.

## Hierarquias independentes de concessão

Existem duas hierarquias acíclicas e independentes exclusivamente para autorização (`inclusion_consultants` e `deactivate_consultants`), compartilhando o mesmo mecanismo estrutural sem criar hierarquia profissional nem superadministrador implícito:

Regras:

- um concedente ativo por consultor titular **e por permissão**, exceto primeira origem e sucessores aprovados;
- sem ciclos dentro de cada `permission_kind`;
- revogação manual propagada a descendentes dependentes daquela permissão;
- desativação ou autodesativação de consultor dispara revogação e cascata em **ambas** as permissões que o consultor detiver (`RD09`), sendo bloqueada atomicamente se o estado **pós-cascata** deixar `0` titulares ativos em qualquer das duas permissões (`FR-011C`, `RD05`, `AMB-05`) ou se qualquer cliente ativo ou jornada ativa ficar sem consultor ativo responsável (`RD11`, `AMB-03`);
- primeiro titular e sucessor independente não dependem da exclusão do concedente anterior;
- cada mudança produz efeito imediato em novas operações durante sessão ativa (`FR-030C`, `RD07`).

## Estados da exclusão

- Solicitação recebida;
- Aguardando sucessão;
- Em processamento;
- Falha recuperável;
- Concluída.

Transições devem ser duráveis, auditáveis e protegidas por autorização.
