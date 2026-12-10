# Estado de testes e verificações

**Última evidência automatizada registrada:** 2026-12-10, lote final da sessão anterior.  
**Última evidência manual registrada:** 2026-12-10, validação completa no navegador e aceite formal da primeira entrega funcional pelo responsável pelo produto.  
**Esta atualização foi produzida sem repetir testes automatizados.** Os resultados automatizados abaixo preservam as saídas já registradas; os resultados manuais refletem as validações confirmadas pelo responsável pelo produto.

## Últimos resultados registrados

| Verificação | Resultado registrado | Escopo e limites |
|---|---|---|
| Pytest | 12 passaram; 1 aviso de depreciação Starlette/HTTPX | Suíte backend existente; chamadas externas usadas pelos testes de setup são simuladas. |
| Vitest | 1 passou | Renderização/formulário pt-BR; cliente Supabase e `fetch` são simulados. |
| Playwright Chromium | 2 passaram | Página inicial e fluxo cadastro → bootstrap → área Consultoria → logout → login. No teste de fluxo, endpoints API/Auth são interceptados com dados sintéticos; não é prova de signup persistente pelo Supabase Auth real. |
| SQL/RLS | `authorization.sql` e `first_consultant.sql` passaram | PostgreSQL/Supabase local real; operações em transação encerradas por `ROLLBACK`. O teste do trigger Auth→identity/locale e do bootstrap é sintético e transacional. |
| Build frontend | TypeScript e Vite concluídos | Aviso: bundle JavaScript principal de aproximadamente 509,21 kB após minificação, acima do limite de aviso de 500 kB. |
| Histórico de migrations | CLI Supabase 3.5.0 listou cinco versões locais iguais às registradas no stack local | Não prova replay completo em banco limpo. As migrations base T022/T023 tiveram registro/aplicação manual anteriormente. |
| Browser manual | **Aceito formalmente (2026-12-10):** configuração inicial do primeiro consultor, acesso à Área da Consultoria com permissão de incluir consultores, persistência da sessão após reload (`F5`), encerramento de sessão sem exibição de cadastro espontâneo, rejeição de login com senha incorreta e novo login mantendo cadastro e permissão adicional em `127.0.0.1:5173` | Validação real ponta a ponta no ambiente local (Supabase Auth + FastAPI + PostgreSQL) com conta sintética. Aprova exclusivamente o primeiro recorte vertical (`AC1`, `AC4` e parte de `AC25`); não conclui integralmente US1 nem os demais critérios do incremento. |
| Resíduos | Contagens registradas como zero após os testes SQL automatizados (antes da conta sintética criada pelo usuário no aceite manual) | Não apagar nem resetar a conta sintética criada pelo usuário para o aceite local. |

O início da saída Vitest foi registrado às 11:18:47 em 2026-12-10. As outras saídas foram produzidas no mesmo lote, mas não contêm carimbo individual confiável; não inferir horário exato. A árvore do browser confirmou o formulário de criação de conta e o título Consultoria VSM.

## Testes existentes

| Tipo | Arquivos | O que cobre hoje |
|---|---|---|
| Pytest | `backend/tests/test_health.py`, `backend/tests/test_localization.py` | Health e formatação pt-BR. |
| Pytest + PostgreSQL | `backend/tests/unit/data/test_identity_consultant.py` | Colunas/restrições de identidade, preferência e cadastro; SQL usa transações com rollback. |
| Pytest API | `backend/tests/unit/consultant/test_initial_setup.py` | Ausência de bearer, configuração/availability, status e serviço-role no bootstrap; dependências HTTPX são mockadas. |
| Vitest | `frontend/src/App.test.tsx` | Formulário pt-BR; `supabase` e `fetch` simulados. |
| Playwright | `frontend/tests/e2e/foundation.spec.ts` | Carregamento local e formulário inicial. |
| Playwright | `frontend/tests/e2e/initial-consultant.spec.ts` | Fluxo visual de auth/bootstrap/logout/login com respostas sintéticas interceptadas. |
| SQL | `supabase/tests/authorization.sql` | RLS positiva própria e negativa cruzada, anon e rollback. |
| SQL | `supabase/tests/first_consultant.sql` | Trigger Auth→identity/preferência, origem, bootstrap único, status e RLS; rollback integral. |
| Fixture | `backend/tests/fixtures/synthetic-user.json`, `frontend/tests/fixtures/synthetic-user.json` | Dados sintéticos do backend e do frontend. |

## Integração real versus simulação

- **Integração real executada:** consultas e transações contra o PostgreSQL local/Supabase, migrations aplicadas no stack local, catálogo RLS, listagem de migrations pela CLI e validação manual completa do primeiro recorte pelo responsável no navegador (cadastro, bootstrap protegido, Área da Consultoria com permissão adicional, persistência após reload, logout sem opção de cadastro espontâneo, rejeição de senha incorreta e novo login preservando cadastro e permissão).
- **Integração sintética (automatizada):** Pytest substitui chamadas HTTP ao Auth/REST; Playwright intercepta `/auth/v1/*` e `/api/*`; Vitest substitui o cliente de auth e `fetch`.
- **Validação manual do primeiro recorte:** **concluída e formalmente aprovada em 2026-12-10** para o recorte funcional inicial (`AC1`, `AC4` e persistência de sessão/permissão de origem em `AC25`).
- **Não verificado:** testes automatizados sem mocks contra Auth real com procedimento de limpeza aprovado (`T126`); replay de todas as migrations em banco vazio; testes de deploy/produção.

## Indicadores de cobertura (evidências existentes)

- **Tarefas em `tasks.md`:** 26/132 concluídas (19,7%); 106 pendentes.
- **Checklist de requisitos:** 29/36 atendidos (80,6%); 7 pendentes.
- **Critérios de aceitação (`spec.md`):** 2/76 validados no recorte local (`AC1`, `AC4`), 1 parcialmente validado (`AC25` — persistência entre sessões no fluxo e-mail/senha) e 73 pendentes (`AC2, AC3, AC5–AC24, AC26–AC76`), além de `SC-001–SC-016` pendentes.

## Critérios ainda não verificados

- Cobertura integral dos 76 critérios de aceitação (73 ainda pendentes + conclusão integral de `AC25`) e dos SC-001–SC-016 da [especificação](./specs/001-fundacao-colaborativa/spec.md).
- Restante de US1: OAuth Google (`AC2`), recuperação de senha (`AC3`) e edição de dados próprios/preferências (`FR-005`).
- Convites de plataforma e de jornada, aceitação por destinatário, delegação e não herança de clientes/jornadas.
- Clientes, jornadas, participação, autorização completa por cliente/jornada/perfil e teste direto cross-profile.
- Revogação, cascata, concorrência, exclusão, sucessão, retomada, auditoria e retenção.
- Acessibilidade automatizada, i18n completa/fallback e testes de Unicode/formatos.
- Integração real de signup/login/logout do Supabase Auth sem persistir fixture; tratar essa validação apenas em ambiente sintético autorizado e com procedimento de limpeza aprovado.
- Gates de publicação, backups/restauração, transporte, exposição de rede, secret scanning e custos.

## Comandos para execução futura

Os comandos abaixo são referências operacionais; **não foram executados durante a criação deste documento**. Execute-os a partir da raiz `vsm`, salvo indicação. Os testes SQL executam fixtures dentro de transações que fazem rollback.

```powershell
uv run --offline --no-sync --directory backend pytest -q
```

Executa toda a suíte Pytest usando o ambiente Python existente, sem sincronizar ou instalar dependências.

```powershell
Set-Location frontend; npm.cmd test
```

Entra em `frontend` e executa a suíte Vitest.

```powershell
Set-Location frontend; npm.cmd run test:e2e -- --workers=1
```

Entra em `frontend` e executa Playwright no Chromium com um worker; o fluxo inicial continua usando mocks, não Auth real.

```powershell
Set-Location frontend; npm.cmd run build
```

Entra em `frontend`, roda as verificações de tipos e gera o build Vite; é build, não teste funcional.

```powershell
docker ps --format "table {{.Names}}\t{{.Image}}"
```

Lista containers ativos para que a pessoa confirme o nome exato do PostgreSQL do projeto local; não use um container de outro projeto.

```powershell
$dbContainer = "<nome-exato-do-container-postgres-local>"
$sql = Get-Content -Raw .\supabase\tests\authorization.sql
$sql | docker exec -i $dbContainer psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres
```

Substitua o placeholder pelo nome conferido na listagem e envia o teste RLS ao PostgreSQL local. `ON_ERROR_STOP` interrompe em erro e o script termina com `ROLLBACK`.

```powershell
$dbContainer = "<nome-exato-do-container-postgres-local>"
$sql = Get-Content -Raw .\supabase\tests\first_consultant.sql
$sql | docker exec -i $dbContainer psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres
```

Substitua o placeholder pelo mesmo nome conferido e envia o teste do trigger/bootstrap ao PostgreSQL local; os dados sintéticos são revertidos pela própria transação.

```powershell
npm.cmd exec --offline --yes --package=supabase@3.5.0 -- supabase migration list
```

Consulta, sem atualizar a CLI, as versões de migration locais e registradas no stack local. Não executa nem reseta migrations.

## Obrigatório antes da publicação

Não considerar este estado suficiente para publicação. Cumprir os gates de segurança, retenção, sucessão, backups, exclusão, autorização, acessibilidade e privacidade descritos em [spec.md](./specs/001-fundacao-colaborativa/spec.md), [deployment.md](./specs/001-fundacao-colaborativa/deployment.md), [test-strategy.md](./specs/001-fundacao-colaborativa/contracts/test-strategy.md) e tarefas T104–T132.
