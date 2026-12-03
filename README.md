# Calculadora NIC2+ / NIC3+

Site estático com as calculadoras de risco de NIC2+ e NIC3+ (regressão logística), publicado em
<https://ricardordfc.github.io/calculadora-nic/>. Todo o cálculo é feito no navegador: nenhum dado
do paciente é enviado ou armazenado.

## Privacidade

> **Este repositório é público.** Nenhum dado individual de paciente pode entrar nele, nem uma vez:
> um arquivo removido depois continua no histórico do git.

Nunca copie para cá arquivos com estes nomes (em qualquer pasta, sem diferenciar maiúsculas):

| Padrão | Exemplo do pipeline |
|---|---|
| `dataset_*` | `dataset_completo.csv`, `dataset_completo_NIC3.csv` |
| `HPV_Tauana_*` | `HPV_Tauana_19_06_26_NIC2_UTF8.csv` |
| `Predicoes_*` | `Predicoes_Modelo_B.csv`, `Predicoes_CrossValidation.csv` |
| `Probabilidades_*` | `Probabilidades_Modelo.csv` |
| `Fold_*` | `Fold_1_Predicoes.csv`, `Fold_1_Metricas.csv` |

Além disso:

- `pipeline-data/` aceita **somente** os arquivos de uma lista fixa (coeficientes, cutoffs, curvas de
  calibração e DCA, métricas e relatórios de validação agregados, tabelas de risco HPV, nomogramas
  e `VERSION`). Qualquer outro nome é rejeitado.
- Arquivos `.csv` fora de `pipeline-data/` são rejeitados.

As regras ficam em `scripts/data-guard.ts` e são aplicadas em três camadas:

1. `.gitignore` ignora os padrões acima.
2. Um gancho de pre-commit (instalado automaticamente pelo `npm install`) bloqueia o commit.
3. O CI roda `npm run check-data` antes do build; se falhar, nada é publicado.

O gancho local pode ser contornado com `git commit --no-verify`. **Não faça isso.** O CI barra a
publicação do site, mas o arquivo já estaria no histórico público.

### Se um dado de paciente for commitado

1. **Não faça push.** Se ainda não houve push, desfaça o commit (`git reset --soft HEAD~1`), remova o
   arquivo do stage e apague-o.
2. Se já houve push, avise imediatamente os responsáveis pelo projeto. É preciso reescrever o
   histórico (por exemplo com `git filter-repo`), forçar o push e pedir ao suporte do GitHub a
   remoção das referências em cache. Considere o dado como exposto.

## Atualizar os modelos após um retreino

O pipeline Python é a fonte da verdade. O site só lê os arquivos de `pipeline-data/`, que são cópias
de saídas do pipeline com nomes padronizados (sempre com sufixo `_NIC2` ou `_NIC3`).

### De onde vem cada arquivo

`NIC2/` = `nomograma_calc_nic2_DCA_v2/nomograma_calc_nic2_DCA_v2/`
`NIC3/` = `nomograma_calc_nic3_DCA_v2/nomograma_calc_nic3_DCA_v2/`

| Arquivo em `pipeline-data/` | Origem |
|---|---|
| `Modelo_B_coeficientes_NIC2.csv`, `Modelo_B_cutoff_NIC2.csv`, `Modelo_Parcial_coeficientes_NIC2.csv`, `Modelo_Parcial_cutoff_NIC2.csv`, `Nomograma_Modelo_B_NIC2.png` | `NIC2/deploy_NIC2/` (mesmo nome) |
| `Modelo_B_coeficientes_NIC3.csv`, `Modelo_B_cutoff_NIC3.csv`, `Modelo_Parcial_coeficientes_NIC3.csv`, `Modelo_Parcial_cutoff_NIC3.csv`, `Nomograma_Modelo_B_NIC3.png` | `NIC3/deploy_NIC3/` (mesmo nome) |
| `Decision_Curve_NICx.csv`, `Curva_Calibracao_NICx.csv`, `Resumo_Final_Validacao_NICx.csv`, `Resumo_Calibracao_NICx.csv`, `Relatorio_Validacao_NICx.txt` | raiz de `NIC2/` ou `NIC3/`, **sem** sufixo no nome original (acrescente `_NIC2`/`_NIC3` ao copiar) |
| `Tabela_Risco_HPV_NIC2.csv` | `NIC2/Tabela_Risco_HPV.csv` |
| `Tabela_Risco_HPV_NIC3.csv` | `NIC3/Tabela_Risco_HPV_NIC3.csv` |
| `VERSION` | versão do pipeline, escrita à mão (ex.: `2.1`) |

### Armadilhas conhecidas

- `NIC2/deploy_NIC3/` contém arquivos **NIC2** (com sufixo `_NIC2`). Nunca copie dessa pasta.
- `NIC3/deploy_NIC3/Tabela_Risco_HPV_NIC3.png` é na verdade a tabela NIC2+. O site não usa esse PNG:
  a tabela vem de `NIC3/Tabela_Risco_HPV_NIC3.csv`, e o build confere que as colunas são do NIC3+.
- As mesmas pastas têm dados de paciente (`dataset_*`, `HPV_Tauana_*`, `Predicoes_*`...). Copie
  **arquivo por arquivo, pelo nome**, nunca com `*` ou copiando a pasta inteira.

### Comandos

Rode a partir da raiz deste repositório, com `TAU` apontando para a pasta do pipeline
(a que contém `nomograma_calc_nic2_DCA_v2/` e `nomograma_calc_nic3_DCA_v2/`):

```bash
TAU="${TAU:?defina TAU com a pasta do pipeline, ex.: TAU=~/tau}"
A="$TAU/nomograma_calc_nic2_DCA_v2/nomograma_calc_nic2_DCA_v2"
B="$TAU/nomograma_calc_nic3_DCA_v2/nomograma_calc_nic3_DCA_v2"
DEST=pipeline-data
for d in NIC2 NIC3; do
  if [ "$d" = NIC2 ]; then S="$A"; else S="$B"; fi
  for f in Modelo_B_coeficientes Modelo_B_cutoff Modelo_Parcial_coeficientes Modelo_Parcial_cutoff; do
    cp "$S/deploy_$d/${f}_$d.csv" "$DEST/"
  done
  cp "$S/deploy_$d/Nomograma_Modelo_B_$d.png" "$DEST/"
  for f in Decision_Curve Curva_Calibracao Resumo_Final_Validacao Resumo_Calibracao; do
    cp "$S/$f.csv" "$DEST/${f}_$d.csv"
  done
  cp "$S/Relatorio_Validacao.txt" "$DEST/Relatorio_Validacao_$d.txt"
done
cp "$A/Tabela_Risco_HPV.csv" "$DEST/Tabela_Risco_HPV_NIC2.csv"
cp "$B/Tabela_Risco_HPV_NIC3.csv" "$DEST/Tabela_Risco_HPV_NIC3.csv"
```

Depois:

1. Atualize `pipeline-data/VERSION` se a versão do pipeline mudou.
2. Rode `npm run build`. Ele confere a lista de arquivos, lê e valida os CSVs (arquivos, variáveis,
   valores numéricos, desfecho certo) e falha com a lista do que estiver errado.
3. Regenere os casos de referência do teste de equivalência (seção "Casos de referência", abaixo)
   e rode `npm test`.
4. Faça o commit. O push no ramo principal publica o site.

## Casos de referência (equivalência com o app Gradio)

`tests/equivalence.test.ts` compara o cálculo do site com 500 casos **sintéticos** calculados pelo
`app.py` v2.1 (o app Gradio), guardados em `tests/fixtures/referencia_app_v2_1.json`. Para cada
caso, a probabilidade precisa coincidir com tolerância de 1e-9, e a classificação e o genótipo de
maior risco precisam ser iguais. Se algum caso divergir, o CI falha e o site não é publicado.

### Quando regenerar

Sempre que os arquivos de modelo em `pipeline-data/` mudarem (retreino) ou o `app.py` mudar. O
teste também falha se a versão em `pipeline-data/VERSION` for diferente da gravada nos casos.

### Como regenerar

Requer Python 3 com `pandas` e `numpy` (o Gradio não é necessário). O script não lê dados de
paciente: ele carrega o `app.py`, entrega a ele só os coeficientes de `pipeline-data/` e calcula
casos gerados com semente fixa.

```bash
NIC3="$TAU/nomograma_calc_nic3_DCA_v2/nomograma_calc_nic3_DCA_v2"
python3 -m venv /tmp/venv-casos && /tmp/venv-casos/bin/pip install -q pandas numpy
/tmp/venv-casos/bin/python -I tools/gerar_casos_referencia.py --app "$NIC3/app.py" --config "$NIC3/config.py"
npm test
```

Use o `app.py` e o `config.py` da pasta NIC3 (versão 2.1, que contém as duas calculadoras).
