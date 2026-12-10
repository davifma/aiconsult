# Quickstart de validação

## Experimentar o fluxo inicial local

1. Confirme que o stack local do Supabase está ativo.
2. Na raiz do repositório, execute:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-local.ps1
   ```

3. Abra `http://127.0.0.1:5173` no navegador e crie a conta inicial.
4. Quando solicitado, leia o código protegido no terminal:

   ```powershell
   Get-Content .\.vsm-runtime\bootstrap-code
   ```

   Digite-o no formulário de configuração. Não compartilhe nem versione esse código.
5. Confirme a área da Consultoria e a permissão de incluir consultores; encerre a sessão e entre novamente.

O script lê chaves do Supabase local sem imprimi-las, mantém a chave privilegiada somente no processo do backend e não reinicia nem redefine o banco. O código de configuração fica em `.vsm-runtime`, ignorado pelo Git e protegido para a conta Windows atual.

## Validações requeridas

As verificações de planejamento abaixo continuam aplicáveis às histórias futuras:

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
