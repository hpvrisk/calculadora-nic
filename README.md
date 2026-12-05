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

- `pipeline-data/` aceita **somente** os arquivos de uma lista fixa (coeficientes, cutoffs,
  relatório de validação agregado e `VERSION`). Qualquer outro nome é rejeitado.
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

O site reproduz o app de referência publicado no Hugging Face
(<https://huggingface.co/spaces/PatriciaPedroso/cervical-neoplasia-risk-calculator>), versão 2.3 do
pipeline. O NIC2+ usa os modelos v2.3; o NIC3+ ainda não foi retreinado e usa os modelos v2.1. Ele só lê os arquivos de `pipeline-data/`, sempre com sufixo `_NIC2` ou `_NIC3`.

### Arquivos permitidos

`scripts/data-guard.ts` só deixa entrar em `pipeline-data/`, por desfecho (`_NIC2` e `_NIC3`):

- `Modelo_B_coeficientes`, `Modelo_B_cutoff`, `Modelo_Parcial_coeficientes`, `Modelo_Parcial_cutoff` (`.csv`);
- `Tabela_Risco_HPV`, `Nomograma_Modelo_B`, `Curva_Calibracao`, `Decision_Curve` (`.png`, mostradas nas abas);
- e `VERSION`, com a versão do pipeline escrita à mão (ex.: `2.3`).

Qualquer outro arquivo é rejeitado, inclusive CSV de curvas, relatórios de validação e dados de paciente.

### De onde vem cada arquivo (v2.3)

| Arquivos | Origem |
|---|---|
| os 4 CSV e as 4 PNG `_NIC2` | Space do Hugging Face, commit `73f6d7a1d7de36a09ecb7f9007de054e9591e40b`, mesmo nome |
| os 4 CSV e as 4 PNG `_NIC3` | pipeline local v2.1, pasta `nomograma_calc_nic3_DCA_v2/nomograma_calc_nic3_DCA_v2/deploy_NIC3/`, mesmo nome (o Space não tem o NIC3+ correto; ver abaixo) |

SHA-256 dos arquivos `_NIC2` nesse commit:

```
f0eac9be80d44de3c2bf78045c19d48c5f15e3f9894584758dda85d563b56d8e  Modelo_B_coeficientes_NIC2.csv
06fb7ee214f0115a9bc687fb282b5ba33d9f500d44d6b276e25b28c9ce49cff2  Modelo_B_cutoff_NIC2.csv
23a2afe959789a257c95424f9ff9948b01c5689520f57f0a1bac3b5f20d2ff78  Modelo_Parcial_coeficientes_NIC2.csv
a5f36930ff7820c57c4c0500dbc99a354581a698e8a8b864c4d5db97e310923a  Modelo_Parcial_cutoff_NIC2.csv
2edd1079b977dcc740bb597d007a7dfd549d81f5fcf9a1acef8299adb3891ad6  Tabela_Risco_HPV_NIC2.png
1faf5ffbfc167c486c3cba10908bfaf9bba3e0b55bc652db2611d3caa670dce3  Nomograma_Modelo_B_NIC2.png
98954f112e28742457b9dde098ca1cdaaf0b88df21211180a7d446923ee7e7d5  Curva_Calibracao_NIC2.png
c6bbcbb6cd0120df6c763dd4ff74f5a447ba480c5e37154829f62180c7d92f98  Decision_Curve_NIC2.png
```

SHA-256 dos arquivos `_NIC3` (v2.1):

```
dd91a95dca7c9448a17e97864f2b94ce6a94971d9ddd101f827fa2dc1f8c077b  Modelo_B_coeficientes_NIC3.csv
d2ec29a6fbc5bc50d5f3d3ea64b12fe36f1710064ebe746d96ecfed517d5f1a1  Modelo_B_cutoff_NIC3.csv
02c7cdeb9a29e99d5cf679ed53906229ea3217722e8296c3946da1506baeb421  Modelo_Parcial_coeficientes_NIC3.csv
2fd766fe1ce48c3484439c236df8355228c1e4625a8af238af8689a7a4c37cf6  Modelo_Parcial_cutoff_NIC3.csv
185ea4e76196192fa62a29176c71238155348ce56c20bd6a787b597e5d94370e  Tabela_Risco_HPV_NIC3.png
e852b71df9f0b567e0fe06f86998cc5945b5af466300f1715712e1b4f93e9468  Nomograma_Modelo_B_NIC3.png
a13ee87ae41279e7ad284f4fd05e00c8481e8f18563660a2cd28828f3c0ffb76  Curva_Calibracao_NIC3.png
0c11b39be2be69da85da811a98fbcc44de1839a62bcc64434cb430a5637b1098  Decision_Curve_NIC3.png
```

Os modelos NIC3+ v2.1 ainda têm a variável álcool (`Etilismo_bin`), que o formulário v2.3 não
pergunta. Como no app de referência, ela entra no cálculo com valor 0 (sem consumo de álcool):
veja `LEGACY_VARIABLES` em `src/lib/model-types.ts`. Quando o NIC3+ for retreinado sem álcool,
basta trocar os arquivos. `VERSION` continua `2.3`, a versão mostrada pelo app nas duas calculadoras.

### Erros do Space que o site não copia

No commit acima, o `app.py` do Space não carrega os arquivos certos:

1. **NIC2+ Estendido** carrega `Modelo_B_coeficientes.csv` (sem sufixo), que é o modelo v2.1 com
   álcool, e procura `Modelo_B_cutoff.csv`, que não existe. Sem esse arquivo, o app usa corte de 50%.
2. **NIC3+**: os arquivos `_NIC3` do Space são cópias byte a byte dos `_NIC2`, então a calculadora
   NIC3+ do Space calcula o NIC2+.
3. **Figuras**: as abas NIC2+ mostram as figuras v2.1 (sem sufixo) e as abas NIC3+ mostram as do NIC2+ v2.3.

Por isso o site usa só os arquivos com sufixo, e o builder (`npm run data`) falha se um modelo
tiver uma variável desconhecida, se faltar um cutoff ou uma figura, ou se coeficientes, cutoff ou
figura do NIC3+ forem iguais aos do NIC2+.

### Comandos

Rode a partir da raiz deste repositório. Copie **arquivo por arquivo, pelo nome**, nunca com `*`
ou copiando uma pasta inteira: as pastas do pipeline também têm dados de paciente.

NIC2+, do Space (troque `REV` pelo commit novo depois de um retreino, e atualize os hashes acima):

```bash
REV=73f6d7a1d7de36a09ecb7f9007de054e9591e40b
URL="https://huggingface.co/spaces/PatriciaPedroso/cervical-neoplasia-risk-calculator/resolve/$REV"
DEST=pipeline-data
for f in Modelo_B_coeficientes_NIC2.csv Modelo_B_cutoff_NIC2.csv \
         Modelo_Parcial_coeficientes_NIC2.csv Modelo_Parcial_cutoff_NIC2.csv \
         Tabela_Risco_HPV_NIC2.png Nomograma_Modelo_B_NIC2.png \
         Curva_Calibracao_NIC2.png Decision_Curve_NIC2.png; do
  curl -sfL -o "$DEST/$f" "$URL/$f" || echo "falhou: $f"
done
sha256sum "$DEST"/*_NIC2.*
```

NIC3+: copie para `pipeline-data/`, um por um, os mesmos 8 nomes com `_NIC3`, da pasta `deploy_NIC3/`
do pipeline NIC3+ (ou dos arquivos de um retreino).

Depois:

1. Abra cada PNG nova e confira que não tem nome de pessoa ou de instituição.
2. Atualize `pipeline-data/VERSION` se a versão do pipeline mudou.
3. Rode `npm run build`. Ele confere a lista de arquivos, lê e valida os CSV e as figuras e falha
   com a lista do que estiver errado.
4. Regenere os casos de referência do teste de equivalência (seção "Casos de referência", abaixo)
   e rode `npm test`.
5. Faça o commit num branch e abra um pull request. O merge no ramo principal publica o site.

## Casos de referência (equivalência com o app de referência)

`tests/equivalence.test.ts` compara o cálculo do site com casos **sintéticos** calculados pelo
`app.py` v2.3 do Space, guardados em `tests/fixtures/referencia_app_v2_3.json`: 250 entradas
por desfecho. O `app.py` roda alimentado com os arquivos de `pipeline-data/`, não com os do Space
(veja "Erros do Space que o site não copia"). Para cada caso, a probabilidade precisa coincidir
com tolerância de 1e-9, e o texto do percentual e a classificação precisam ser iguais. Se algum
caso divergir, o CI falha e o site não é publicado.

### Quando regenerar

Sempre que os arquivos de modelo em `pipeline-data/` mudarem (retreino) ou o `app.py` mudar. O
teste também falha se a versão em `pipeline-data/VERSION` for diferente da gravada nos casos.
Depois de mudar `pipeline-data/`, rode também `npm run test-models`, que atualiza
`tests/fixtures/models.json`, os modelos usados nos testes de cálculo e de interface.

### Como regenerar

Requer Python 3 com `pandas` e `numpy` (o Gradio não é necessário). O script não lê dados de
paciente: ele carrega o `app.py`, entrega a ele só os arquivos de `pipeline-data/` e calcula
casos gerados com semente fixa. O `app.py` **não entra no repositório**: baixe-o para uma pasta
temporária, sempre do mesmo commit dos arquivos `_NIC2`.

```bash
REV=73f6d7a1d7de36a09ecb7f9007de054e9591e40b
TMP=$(mktemp -d)
curl -sfL -o "$TMP/app.py" "https://huggingface.co/spaces/PatriciaPedroso/cervical-neoplasia-risk-calculator/resolve/$REV/app.py"
python3 -m venv "$TMP/venv" && "$TMP/venv/bin/pip" install -q pandas numpy
"$TMP/venv/bin/python" -I tools/gerar_casos_referencia.py --app "$TMP/app.py"
npm test
rm -rf "$TMP"
```

Para gerar só um desfecho, use `--outcomes nic2` (ou `nic3`).

