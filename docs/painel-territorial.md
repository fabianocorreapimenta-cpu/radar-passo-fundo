# Painel territorial dinâmico por bairro

## Comportamento

O painel logo abaixo dos atalhos de bairro usa o valor selecionado no filtro territorial para recalcular:

- quantidade de pedidos do recorte;
- cinco autorias com mais registros, com contagem e barras;
- cinco assuntos mais frequentes, com filtro clicável;
- grupos de pedidos semelhantes na mesma rua e no mesmo bairro, quando catalogados.

Os atalhos de bairro e o seletor passam a emitir o mesmo evento de mudança. O painel e a lista de pedidos semelhantes reagem a essa seleção.

## Base atual e limites

A implementação usa os 30 registros de \`localidades.js\`, extraídos da agenda legislativa da 78ª Reunião Plenária Ordinária, de 01/12/2025.

- 28 dos 30 registros têm bairro identificado;
- os 28 registros identificados estão distribuídos por 18 bairros;
- dois registros permanecem sem bairro estruturado;
- os únicos grupos de pedidos semelhantes hoje registrados são dois casos com dois pedidos cada: Rua Tranquilo Grazziotin, Cidade Nova (Diego Milani), e Rua São Sebastião, Vera Cruz (Edgar Gomes).

Esses dados não permitem indicadores na escala do exemplo do Radar PTlândia, que apresenta centenas de registros por bairro. O Radar mostra somente os totais que consegue comprovar no catálogo atual. A agenda é de 01/12/2025; sua data não deve ser apresentada como data individual de protocolo. Os grupos semelhantes vêm da mesma agenda e não comprovam repetição entre sessões ou falta de atendimento pela Prefeitura.

## Testes

O workflow \`.github/workflows/teste-painel-bairro.yml\` verifica sintaxe e invariantes do catálogo. A suíte confirma os recortes de Vera Cruz e Cidade Nova, os autores líderes, os grupos semelhantes e o vínculo entre a seleção do bairro e o painel.

Executar localmente na raiz do repositório:

\`\`\`bash
node --check localidades-ui.js
node --check radar-insights.js
node scripts/tests/test-locality-insights.mjs
\`\`\`
