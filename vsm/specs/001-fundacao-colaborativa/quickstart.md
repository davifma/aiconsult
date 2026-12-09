# Quickstart de validação

Este guia descreve validação de planejamento, não instalação ou implementação.

## Validações requeridas

1. Ler a especificação e confirmar rastreabilidade dos FR/NFR/AC.
2. Revisar o modelo de dados e todas as restrições.
3. Validar a matriz de autorização por perfil, cliente e jornada.
4. Revisar o contrato OpenAPI planejado.
5. Confirmar que o plano não exige serviços gratuitos como banco definitivo.
6. Confirmar que todos os testes automatizados necessários estão previstos.
7. Confirmar que a política central de retenção permanece pendente.

## Cenários de validação futura

### Autenticação

- e-mail/senha;
- Google;
- recuperação;
- encerramento de sessão;
- alteração de autorização durante sessão ativa.

### Autorização

- cliente não autorizado;
- jornada não autorizada;
- perfil incorreto;
- permissão adicional ausente;
- elevação indevida;
- RLS negativa.

### Convites

- convite individual legítimo;
- destinatário incorreto;
- convite expirado;
- convite revogado;
- link compartilhável reutilizado;
- aprovação individual;
- participação duplicada.

### Cascata e sucessão

- concessão ativa única;
- rejeição de ciclo;
- exclusão ou desativação do concedente;
- revogação em cascata;
- concorrência;
- último titular;
- sucessor independente;
- ausência de sucessor elegível.

### Exclusão

- solicitação;
- confirmação;
- aguardando sucessão;
- processamento;
- falha recuperável;
- conclusão;
- dados externos e backups.

### Internacionalização

- pt-BR padrão;
- preferência individual;
- fallback;
- Unicode;
- timezone;
- formatos regionais.

### Privacidade

- dados sintéticos;
- ausência de credenciais em logs;
- minimização;
- anonimização;
- retenção;
- solicitação de titular.

## Gates antes da implementação

- checklist de requisitos aprovado para planejamento;
- Constituição 1.1.0 revisada;
- política de dados futura registrada como pendência;
- nenhuma exceção constitucional aprovada.
