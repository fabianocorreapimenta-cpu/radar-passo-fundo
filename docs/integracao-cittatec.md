# Integração automatizada com o Portal Legislativo Cittatec

## Estado da investigação (14/12/2026)

A Câmara Municipal de Passo Fundo aponta o Portal Legislativo Cittatec como sistema de consulta de matérias. O endereço público usado pelo portal é:

- Portal: https://cmpf.cittatec.com.br/portal-legislativo/
- OpenAPI: https://cmpf.cittatec.com.br/v3/api-docs/open-data-leg

A especificação OpenAPI 3.1.0 foi consultada a partir do runner do GitHub Actions.

### Rotas relevantes identificadas

- `GET /public/parlamentares/legislaturas/atual`: parlamentares da legislatura atual.
- `GET /public/parlamentares/legislaturas/{idLegislatura}`: parlamentares por legislatura.
- `GET /public/sessoes/anos`: anos com sessões cadastradas.
- `GET /public/tipos-sessoes`: tipos de sessão; o schema informa `contabilizaFrequencia` e `mostraPresenca`.
- `GET /public/sessoes/{id}/presencas`: relatório de presenças de uma sessão.
- `GET /public/sessoes/{id}/quorum`: relatório de comparecimento e verificações de quórum.
- `GET /public/mandatos/{idPessoa}/frequencia/{ano}`: resumo anual com os campos `frequencia`, `justificada` e `nroSessoes`.
- `GET /public/relatorios/votacoes`: relatório consolidado de votações.

O schema `FrequenciaSessoesDTO` contém a frequência, as justificativas e o número de sessões por tipo. O tipo de sessão informa se conta para frequência. A implementação futura precisa usar esse campo como critério oficial de denominador, não incluir solenidades/eventos indiscriminadamente e comparar amostras com atas e relatórios oficiais.

### Autenticação e impedimento atual

A raiz da API de dados, chamada sem tenant, respondeu HTTP 400 com mensagem solicitando o identificador do tenant no cabeçalho ou parâmetro. A especificação OpenAPI informa autenticação HTTP Bearer/JWT.

A aplicação web pública usa:
- `/api/conecta/oauth/token/anonimo` para solicitar token anônimo;
- ação `token_anonimo` na etapa de reCAPTCHA antes da chamada de token;
- cabeçalho `Anonymous-Access-Key` quando existe uma chave de acesso recebida na resposta.

O HTML da Câmara institucional bloqueou o runner automatizado com HTTP 403. O portal Cittatec e a especificação OpenAPI, por outro lado, responderam. Entretanto, não foi identificado um fluxo documentado de autenticação servidor-a-servidor nem foram fornecidos tenant ID, credencial, token de integração ou liberação específica para esse uso.

**Não automatizar nem contornar reCAPTCHA. Não reutilizar tokens de sessão do navegador. Não inventar tenant ID ou cabeçalhos.**

## O que solicitar à Câmara/Cittatec

Solicitar formalmente:

1. O tenant ID de Passo Fundo e o nome exato do cabeçalho ou parâmetro aceito pela API.
2. Credencial oficial para integração automatizada servidor-a-servidor (por exemplo, OAuth client credentials ou chave de API), sem depender de reCAPTCHA interativo.
3. Escopos/permissões mínimos para consultar composição parlamentar, sessões, presença, quórum e frequência.
4. Documentação do fluxo de autenticação, endpoint de token, expiração/renovação e limites de requisição.
5. Confirmação de que a API e os relatórios podem ser consumidos e republicados em um projeto independente de transparência, sempre com referência à fonte oficial.
6. Exemplos de resposta JSON e critérios oficiais para contar sessões e frequência, inclusive como a API contabiliza justificativas, licenças, substituições e sessões não computáveis.

## Contactos oficiais publicados pela Câmara

- Seção de Tecnologia da Informação: (54) 3316-7354; suporte de TI: (54) 3316-7353.
- E-mails publicados para TI: ti@cmpf.rs.gov.br e tecnologia@cmpf.rs.gov.br.
- Departamento Legislativo: (54) 3316-7309, (54) 3316-7359 e (54) 3316-7366.
- Suporte Legislativo: (54) 3316-7305; suporte.leg@cmpf.rs.gov.br.

Fontes da Câmara:
- https://www.camarapf.rs.gov.br/estrutura-administrativa/view/9/secao-de-tecnologia-da-informacao
- https://www.camarapf.rs.gov.br/estrutura-administrativa/view/14/departamento-legislativo
- https://camarapf.rs.gov.br/pagina/view/78

## Regra de publicação do Radar

A coleta deve ficar em staging até:
- autenticação oficial funcionar no runner;
- tenant confirmado como Passo Fundo;
- composição e sessões serem retornadas com dados coerentes;
- presença/frequência ser comparada com relatórios oficiais de uma amostra de sessões;
- validação de completude, atualidade, duplicidades e denominadores passar.

Qualquer erro de autenticação, resposta vazia inesperada, tenant não confirmado, alteração fora dos limites ou divergência não explicada deve encerrar a execução sem gravar os arquivos publicados. A última versão aprovada permanece no ar.

A PR #2 continua em rascunho. Nenhuma atualização foi integrada à branch `main`, e a automação diária ainda não está ativa em produção.
