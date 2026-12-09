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

O site reproduz o cálculo do app de referência publicado no Hugging Face
(<https://huggingface.co/spaces/PatriciaPedroso/cervical-neoplasia-risk-calculator>). Os modelos
publicados (versão 3.0) são os dos dois desfechos reajustados **sem a variável álcool**, que não foi
significativa na análise multivariada. O site só lê os arquivos de `pipeline-data/`, sempre com
sufixo `_NIC2` ou `_NIC3`.

### Arquivos permitidos

`scripts/data-guard.ts` só deixa entrar em `pipeline-data/`, por desfecho (`_NIC2` e `_NIC3`):

- `Modelo_B_coeficientes`, `Modelo_B_cutoff`, `Modelo_Parcial_coeficientes`, `Modelo_Parcial_cutoff` (`.csv`);
- `Tabela_Risco_HPV`, `Nomograma_Modelo_B`, `Curva_Calibracao`, `Decision_Curve` (`.png`, mostradas nas abas),
  cada uma em português e em inglês: `<Figura>_<NIC2|NIC3>_pt.png` e `<Figura>_<NIC2|NIC3>_en.png`;
- e `VERSION`, com a versão do pipeline escrita à mão (ex.: `3.0`).

Qualquer outro arquivo é rejeitado, inclusive figuras sem sufixo de idioma, CSV de curvas,
relatórios de validação e dados de paciente.

### De onde vem cada arquivo (v3.0)

| Arquivos | Origem |
|---|---|
| os 4 CSV `_NIC2` | Space do Hugging Face, commit `73f6d7a1d7de36a09ecb7f9007de054e9591e40b`, mesmo nome; a pasta local `nomograma_calc_nic2_sem_etilismo/` reproduz os mesmos valores |
| os 4 CSV `_NIC3` | pipeline local, pasta `nomograma_calc_nic3_sem_etilismo/`, nomes sem o sufixo `_NIC3` (o Space não tem o NIC3+ correto; ver abaixo) |
| as 16 PNG | redesenhadas com os dados e cálculos do pipeline, no padrão visual comum (ver "Figuras por idioma") |

SHA-256 dos CSV `_NIC2` nesse commit:

```
f0eac9be80d44de3c2bf78045c19d48c5f15e3f9894584758dda85d563b56d8e  Modelo_B_coeficientes_NIC2.csv
06fb7ee214f0115a9bc687fb282b5ba33d9f500d44d6b276e25b28c9ce49cff2  Modelo_B_cutoff_NIC2.csv
23a2afe959789a257c95424f9ff9948b01c5689520f57f0a1bac3b5f20d2ff78  Modelo_Parcial_coeficientes_NIC2.csv
a5f36930ff7820c57c4c0500dbc99a354581a698e8a8b864c4d5db97e310923a  Modelo_Parcial_cutoff_NIC2.csv
```

SHA-256 dos CSV `_NIC3`:

```
4ee25874706fda1be582c01c7f5b5c1cc58566092a50df50744a467bc174b594  Modelo_B_coeficientes_NIC3.csv
93dd1f9ab520da82097bea3140899c279c6a67948e3e69ad3cc32ea7f41b6ef4  Modelo_B_cutoff_NIC3.csv
24f0a276a63824b908459b35cbfa4deae144e2918069f4982844a7e05d7f1154  Modelo_Parcial_coeficientes_NIC3.csv
0eafd704bbe991fcb8c41aca45ea9c66d6d925df2fba0e5990be6d8e114d2dfe  Modelo_Parcial_cutoff_NIC3.csv
```

### Figuras por idioma

As figuras do app de referência misturavam português e inglês. Agora cada figura existe nos dois
idiomas, e a calculadora mostra a do idioma ativo. As figuras são redesenhadas fora deste
repositório, por um gerador local que fica ao lado das pastas do pipeline (`figuras_idioma/`).
Ele usa os mesmos dados e cálculos dos scripts `04_nomograma.py`, `05_calibracao.py`,
`06_decision_curve_analysis.py` e `07_tabela_risco_hpv*.py`, os coeficientes e cutoffs deste
`pipeline-data/` e o dataset local. O gerador lê dados de paciente e por isso **nunca** entra
neste repositório. Daqui só passam as PNGs.

As 4 figuras seguem um padrão visual comum: mesma fonte, mesma largura (2.400 px), mesma escala
de texto (mínimo de 10 pt) e mesmas espessuras de linha.

A curva LOESS das figuras de calibração é calculada sem iterações de reponderação robusta
(`it=0`). O script `05_calibracao.py` do pipeline usa o padrão (`it=3`), que não serve para
desfecho binário e achatava a curva em 0 e em 1; por isso ela difere da figura do pipeline.

A cada execução, o gerador confere que:

- os valores desenhados (curvas, pontos, escalas, cutoff, células) são os registrados para o modelo
  publicado;
- o texto respeita o tamanho mínimo e a fonte comum, sem rótulos sobrepostos nas escalas do
  nomograma, e todas as figuras têm a mesma largura;
- entre as versões em português e em inglês muda apenas o texto;
- as PNGs não têm metadados (nomes, caminhos).

A tabela de risco HPV do NIC3+ publicada antes era a do NIC2+ (o script de deploy do NIC3+
copiava a tabela feita com a definição de NIC2+). A versão atual usa os dados do NIC3+, com
NIC2 isolado contado como negativo.

As figuras usam a fonte Liberation Sans, que tem as mesmas medidas da Arial do pipeline.

SHA-256 das 16 figuras:

```
a02953ceb72322d7983dc7cdd3a6c950d4088da41a9a1c1e7ac0ad2fbd731a58  Curva_Calibracao_NIC2_en.png
79758ce629a9fa78688456c8e72d2481a0768759805e46ddb391d64b472a6a8c  Curva_Calibracao_NIC2_pt.png
0c27850c7dbe1d7b6e7cc9b677c08b2c41ff0c59c3a6f9c7e6e36cfb3de213b4  Curva_Calibracao_NIC3_en.png
8f82e10f050929f0398aef8f55e0688b3b28fb7bb8b556416babe88682da5899  Curva_Calibracao_NIC3_pt.png
b6bd2709e09ef030d4ee71e477e53e6865814c8a3b7ed5676e9516c97584c869  Decision_Curve_NIC2_en.png
5bcf9bcdbd5d63e92e18fe3ad95cba6080118b457cfd4a3dcea1b0b2526757ec  Decision_Curve_NIC2_pt.png
b940af2610ff0e97da5cb2f62006913580653f772df89d5376ec24cf3efec3a0  Decision_Curve_NIC3_en.png
b54c00edd4045f83d720e44993f9bc16a2533541042a8484d3a3f36a4cd096af  Decision_Curve_NIC3_pt.png
09c8228e2608c68cd221a35252bb3bdef889efc6a45cf97802f86c61ebb37ca9  Nomograma_Modelo_B_NIC2_en.png
05731b77867ec38fae899990653e65523242d9d4ea61a5698ac52153b0b17eeb  Nomograma_Modelo_B_NIC2_pt.png
04621d8e3c48d01372f5b115fad7b7f43ae80a4c607d64a5398ec51fd6949ed3  Nomograma_Modelo_B_NIC3_en.png
b2624316e0033d4a8f4e53bb99e806c0a2633d6fcf5b2711c667a841ce5842a3  Nomograma_Modelo_B_NIC3_pt.png
bcdf78f7f18aea19b0021e8bbcdf467e2232192fa2e89eb452299199839d547b  Tabela_Risco_HPV_NIC2_en.png
48793a8950af9416b99bdf6513e7757c43ffd764a7fb3f3fb825659dd8f5d851  Tabela_Risco_HPV_NIC2_pt.png
7ca46664997c403c722e8bf0be3cd4f932708ca3eb7e59843c1cd1d69be7736a  Tabela_Risco_HPV_NIC3_en.png
31c42649a1544300aec9ccc6a43b8f4060931b2fce34bd0dae82903cd92fc0c8  Tabela_Risco_HPV_NIC3_pt.png
```

### Erros do Space que o site não copia

No commit acima, o `app.py` do Space não carrega os arquivos certos:

1. **NIC2+ Estendido** carrega `Modelo_B_coeficientes.csv` (sem sufixo), que é o modelo v2.1 com
   álcool, e procura `Modelo_B_cutoff.csv`, que não existe. Sem esse arquivo, o app usa corte de 50%.
2. **NIC3+**: os arquivos `_NIC3` do Space são cópias byte a byte dos `_NIC2`, então a calculadora
   NIC3+ do Space calcula o NIC2+.
3. **Figuras**: as abas NIC2+ mostram as figuras v2.1 (sem sufixo) e as abas NIC3+ mostram as do NIC2+ v2.3.

Por isso o site usa só os arquivos com sufixo, e o builder (`npm run data`) falha se um modelo
tiver uma variável desconhecida, se faltar um cutoff ou uma figura em algum idioma, ou se
coeficientes, cutoff ou figura do NIC3+ (no mesmo idioma) forem iguais aos do NIC2+.

### Comandos

Rode a partir da raiz deste repositório. Copie **arquivo por arquivo, pelo nome**, nunca com `*`
ou copiando uma pasta inteira: as pastas do pipeline também têm dados de paciente.

NIC2+, do Space (troque `REV` pelo commit novo depois de um retreino, e atualize os hashes acima):

```bash
REV=73f6d7a1d7de36a09ecb7f9007de054e9591e40b
URL="https://huggingface.co/spaces/PatriciaPedroso/cervical-neoplasia-risk-calculator/resolve/$REV"
DEST=pipeline-data
for f in Modelo_B_coeficientes_NIC2.csv Modelo_B_cutoff_NIC2.csv \
         Modelo_Parcial_coeficientes_NIC2.csv Modelo_Parcial_cutoff_NIC2.csv; do
  curl -sfL -o "$DEST/$f" "$URL/$f" || echo "falhou: $f"
done
sha256sum "$DEST"/*_NIC2.*
```

NIC3+: copie para `pipeline-data/`, um por um, os 4 CSV da pasta do pipeline NIC3+
(`nomograma_calc_nic3_sem_etilismo/` ou a do retreino), acrescentando `_NIC3` ao nome.

Figuras: rode o gerador `figuras_idioma/` (veja o README dele) e copie as 16 PNGs da pasta
`saida/` dele, pelo nome, para `pipeline-data/`. Atualize os SHA-256 da seção "Figuras por idioma".

Depois:

1. Abra cada PNG nova e confira que não tem nome de pessoa ou de instituição.
2. Atualize `pipeline-data/VERSION` se a versão do pipeline mudou.
3. Rode `npm run build`. Ele confere a lista de arquivos, lê e valida os CSV e as figuras e falha
   com a lista do que estiver errado.
4. Regenere os casos de referência do teste de equivalência (seção "Casos de referência", abaixo)
   e rode `npm test`.
5. Atualize os números da página "Como o modelo foi desenvolvido" e dos cartões da tela inicial em
   `src/content/methodology.ts` (AUC aparente, coorte, período, risco por genótipo). Cada valor tem, num
   comentário, o arquivo e a linha de origem no pipeline: confira as origens e troque os valores
   copiando todas as casas. Os pontos de corte não ficam lá: vêm dos arquivos `_cutoff` deste
   `pipeline-data/`.
6. Faça o commit num branch e abra um pull request. O merge no ramo principal publica o site.

## Faixas de leitura do resultado

A barra do resultado mostra quatro faixas (Baixo < 10%, Intermediário 10–25%, Alto 25–50%,
Muito alto ≥ 50%), definidas em `src/lib/bands.ts`. São **faixas de leitura** definidas pela autora
para orientar a interpretação: não fazem parte do modelo nem da sua validação. A classificação do
modelo continua sendo a do ponto de corte de Youden, mostrado na mesma barra.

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

