# Modelo de dados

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
- status ativo, desativado, excluído.
- created_at.

Uma pessoa pode permanecer cadastrada sem participação em jornada ou permissão adicional.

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

### inclusion_permission

- identity_id do consultor titular.
- status ativo, revogado.
- grant_count/hierarquia representada por relações separadas.
- current_grantor_id pode ser nulo para origem inicial ou sucessor autorizado.
- created_at, revoked_at.

Cada consultor possui no máximo um concedente ativo.
Primeiro titular e sucessores legitimamente estabelecidos não possuem concedente ativo.

### permission_grant

- id UUID.
- grantor_identity_id, exceto origens sem concedente.
- grantee_identity_id.
- permission_kind sempre inclusion_consultants.
- status ativo, revogado.
- granted_at, revoked_at.
- cascade_root_grant_id opcional.
- revoked_reason.

Preserva histórico. Não pode formar ciclo.

### permission_revocation

- id UUID.
- grant_id.
- revoked_by_identity_id.
- kind manual, automatic_cascade, definitive_availability, succession.
- created_at.

### platform_invitation

- id UUID.
- issuer_identity_id.
- invited_identity_id ou email_reference protegido.
- status pending, accepted, expired, revoked.
- expires_at.
- created_at, revoked_at.

Somente o emissor pode revogar manualmente.
Somente o destinatário legítimo e autenticado pode aceitar.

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
- outgoing_identity_id.
- incoming_identity_id.
- outgoing_grant_ids afetados.
- status pending, authorized, completed, rejected.
- authorized_at, completed_at.

O sucessor recebe autoridade independente e não é revogado pela exclusão do titular anterior.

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

## Hierarquia de concessão

A hierarquia é uma estrutura acíclica exclusivamente para autorização.

Regras:

- um concedente ativo por consultor titular, exceto primeira origem e sucessores aprovados;
- sem ciclos;
- revogação propagada a descendentes dependentes;
- primeiro titular e sucessor independente não dependem da exclusão do concedente anterior;
- cada mudança atualiza novas operações durante sessão ativa.

## Estados da exclusão

- Solicitação recebida;
- Aguardando sucessão;
- Em processamento;
- Falha recuperável;
- Concluída.

Transições devem ser duráveis, auditáveis e protegidas por autorização.
