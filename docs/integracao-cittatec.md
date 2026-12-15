# Integração do Radar com o Portal Legislativo Cittatec

**Situação em 15/12/2026:** preparação técnica concluída; credenciais oficiais ainda pendentes.  
**Ambiente:** branch `redesign-radar-ptlandia`. Nenhuma mudança foi aplicada à `main` ou ao banco de produção nesta etapa.

## 1. Fonte e autorização

Portal Legislativo da Câmara Municipal de Passo Fundo:

- Portal: https://cmpf.cittatec.com.br/portal-legislativo/
- Documentação OpenAPI identificada: https://cmpf.cittatec.com.br/v3/api-docs/open-data-leg

A documentação identificada descreve recursos relacionados a parlamentares, sessões, presenças, quórum, frequência e votações. A integração automática depende de confirmação formal da Câmara/Cittatec sobre:

1. tenant ID correto e forma de envio;
2. credencial servidor-a-servidor e formato do token;
3. escopos autorizados para cada conjunto de dados;
4. rotas, paginação, filtros, limites e política de atualização;
5. condições de reutilização e republicação, com crédito e link da fonte.

Foi enviado pedido formal em 14/12/2026 para `ti@cmpf.rs.gov.br`, com cópia para `tecnologia@cmpf.rs.gov.br` e `suporte.leg@cmpf.rs.gov.br`. O pedido ainda não tinha resposta registrada na última conferência desta etapa.

**Não automatizar o fluxo de token anônimo com reCAPTCHA.** A integração deve usar apenas credenciais de máquina fornecidas ou autorizadas expressamente pela Câmara/Cittatec. Não tentar contornar CAPTCHA, bloqueios, limites ou controles de acesso.

## 2. Situação técnica encontrada

### Coleta atual

O workflow `.github/workflows/atualizacao-camara.yml` chama `scripts/atualizar_camara.py`, que consulta as páginas HTML da Câmara para composição parlamentar e listas de presença.

O README registra que o ambiente automatizado recebeu HTTP 403 nessas páginas. O coletor atual falha de forma conservadora e preserva os últimos arquivos válidos quando a fonte falha ou a validação é inconclusiva. Essa proteção deve ser mantida até a migração para a API autorizada.

### Modelo atual do Supabase

Tabelas relevantes já existentes:

- `sources`: fonte, URL, data de consulta e publicação;
- `council_members` e `council_member_terms`: parlamentares, situação e histórico de mandatos/partidos;
- `legislative_items`: número oficial, título, resumo, tipo, protocolo, situação, autoria individual, fonte e URL oficial;
- `votes`: voto de um parlamentar em uma matéria;
- `neighborhoods`, `demands` e `demand_status_history`: acompanhamento territorial;
- `budget_summary_imports`, `budget_summary_import_rows` e `budget_summary_entries`: padrão já usado para importação, validação e publicação de dados orçamentários.

Auditoria realizada em 15/12/2026:

| Tabela | Registros | Publicados |
|---|---:|---:|
| sources | 25 | 25 |
| council_members | 25 | 24 |
| council_member_terms | 32 | 32 |
| legislative_items | 60 | 0 |
| votes | 0 | 0 |
| neighborhoods | 22 | 22 |
| demands | 30 | 0 |
| demand_status_history | 30 | 30 |

As tabelas legislativas e territoriais usam RLS. As políticas públicas de leitura exigem `is_published = true`; a gestão fica restrita a usuários com acesso de editor. Portanto, uma importação pode ser armazenada e revisada sem ficar automaticamente visível no site.

### Lacunas para reproduzir a análise do PTlândia

1. `legislative_items` ainda não possui um identificador estável do registro na Cittatec. Número oficial isolado não é chave segura para sincronização.
2. Não existe tabela própria para sessões plenárias.
3. Não existe tabela própria para presença/ausência por parlamentar e sessão.
4. `votes` não possui vínculo explícito com uma sessão plenária.
5. `legislative_items` suporta um único `council_member_id`; é necessário confirmar se há matérias com múltiplos autores e, se houver, modelar a relação N:N.

## 3. Arquitetura de sincronização proposta

Depois da autorização e da validação do contrato OpenAPI:

1. **Coleta:** processo de servidor agenda a execução e consulta somente rotas documentadas e autorizadas.
2. **Evidência:** cada execução registra fonte, instante de coleta, versão/identificador do registro e hash do payload recebido.
3. **Área de preparação:** guardar o payload bruto em estrutura interna não exposta pela Data API pública. Não sobrescrever diretamente os dados visíveis.
4. **Normalização:** mapear parlamentares, mandatos, matérias, sessões, presença e votos para o modelo do Radar.
5. **Validação:** checar identificadores únicos, datas, autoria, URLs oficiais, consistência de sessão, totais e relações entre votos e parlamentares.
6. **Comparação:** identificar inclusões, alterações e desaparecimentos. Um registro ausente numa resposta incompleta não deve ser apagado.
7. **Revisão/publicação:** novos dados entram como não publicados; a publicação continua sendo uma decisão editorial/admin, não efeito automático da coleta.
8. **Falha segura:** se faltar página, token, lote ou campo obrigatório, interromper o lote e preservar a última versão íntegra.

### Extensões de banco a avaliar quando a API for autorizada

- adicionar `provider_record_id` (ou identificador equivalente) e uma chave única por fonte às matérias;
- criar `legislative_sessions` com ID externo, tipo, número, data, situação, URL oficial e fonte;
- criar `session_attendance` com sessão, parlamentar, estado de presença conforme o sistema oficial, fonte e evidência;
- relacionar `votes` a `legislative_sessions`;
- criar `legislative_item_authors` caso a API confirme coautoria/múltiplos autores;
- criar log de execução e staging de payloads semelhante ao fluxo de importação orçamentária.

Essas extensões são uma proposta de projeto, não uma migração já aplicada. Antes de criar tabelas ou índices, conferir o esquema completo, as constraints e as políticas RLS atuais e preparar uma migration revisável.

## 4. Segredos e segurança

- Tenant ID, token Cittatec e credencial de escrita do Supabase devem ficar em secrets de ambiente de servidor (GitHub Actions ou Supabase Edge Function), nunca em `index.html`, `app.js`, `dados.js` ou qualquer outro arquivo público.
- A chave publishable que já está no frontend permanece limitada às consultas públicas filtradas por RLS.
- Não gravar tokens ou cabeçalhos de autorização em logs, artefatos ou mensagens de erro.
- Se a integração usar a chave secreta nova do Supabase, seguir a documentação atual: secret keys não são JWTs e devem ser enviadas no cabeçalho `apikey`, não como `Authorization: Bearer`. Nunca expor essa chave no navegador.
- Usar menor privilégio possível e credencial separada por serviço, quando a plataforma permitir.

## 5. Critérios de aceitação antes de ativar a rotina

- resposta de autenticação obtida por credencial oficial;
- tenant e permissões confirmados;
- OpenAPI/contrato salvo e revisado;
- coleta de teste somente leitura, com paginação completa;
- prova de que todos os lotes foram recebidos (sem lacunas silenciosas);
- reconciliação de amostras com a interface/documentos oficiais da Câmara;
- teste de idempotência: executar duas vezes não duplica matérias, votos nem presenças;
- teste de falha: token inválido, timeout, paginação interrompida ou registro inconsistente não altera a última coleta válida;
- RLS, privilégios e fluxo de revisão/publicação testados;
- histórico de sincronizações e links de evidência disponível para auditoria.


## 6. Preparação offline já implementada

A branch contém um validador de contrato intermediário em `scripts/cittatec/validate_snapshot.py`. Ele não presume os nomes de propriedades da API. O adapter que converte os nomes reais do OpenAPI para o contrato do Radar será feito após receber a confirmação de rotas e permissões.

O validador verifica:

- IDs externos obrigatórios e sem duplicação;
- referências entre autoria, parlamentar, sessão, matéria, presença e voto;
- datas ISO 8601, preservando fuso quando houver horário;
- domínios HTTPS institucionais nas URLs oficiais;
- situação legislativa e estado de presença em classificações explícitas;
- não contabilização de frequência para sessões que não contam presença;
- duplicação de registro de presença para a mesma sessão e parlamentar.

A fixture em `scripts/cittatec/fixtures/valid_snapshot.json` é sintética, com prefixo `fixture-`, e não representa dados reais. A suíte de dez testes é executada pelo workflow `.github/workflows/teste-cittatec.yml`.

**Verificação em 15/12/2026:** execução GitHub Actions #8 concluída com sucesso, com os dez testes automatizados e a validação da fixture aprovados. Isso comprova somente o contrato offline, não a integração com a API nem a precisão de qualquer dado real. A prévia da branch foi publicada em https://cd224d4b.radar-passo-fundo.pages.dev/.

Comandos locais:
```bash
python -m unittest discover -s scripts/cittatec/tests -v
python scripts/cittatec/validate_snapshot.py scripts/cittatec/fixtures/valid_snapshot.json
```

O validador não faz chamadas de rede, não lê credenciais, não escreve no Supabase e não publica registros.

## 7. Próxima ação pendente


Assim que a Câmara/Cittatec responder, validar o tenant, a autenticação, os escopos e a documentação das rotas. Só então implementar o cliente API específico, preparar a migration necessária e fazer uma primeira coleta em modo somente leitura.
