"""Gera os casos de referência do teste de equivalência a partir do app.py v2.3 do app de referência.

Os casos são SINTÉTICOS: nenhum dado de paciente é lido. O script roda o app.py real do Space do
Hugging Face, mas alimentado com os arquivos de pipeline-data/ (os mesmos que o site usa), e grava
as entradas e as saídas em tests/fixtures/referencia_app_v2_3.json.

O Space carrega para o NIC2+ Estendido os arquivos sem sufixo (Modelo_B_coeficientes.csv e
Modelo_B_cutoff.csv), que lá estão errados. Aqui esses nomes recebem os arquivos _NIC2 de
pipeline-data/, então o app calcula com os modelos corretos.

Requisitos: Python 3 com pandas e numpy (o Gradio não é necessário: a interface é substituída
por um módulo vazio, que não participa do cálculo). O app.py NÃO entra no repositório: baixe-o
para uma pasta temporária (veja a seção "Casos de referência" do README).

Uso, a partir da raiz deste repositório:

    python3 -I tools/gerar_casos_referencia.py --app CAMINHO/app.py [--outcomes nic2,nic3]
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import random
import shutil
import sys
import tempfile
import types
from pathlib import Path
from unittest.mock import MagicMock

import numpy

ROOT = Path(__file__).resolve().parent.parent
SEED = 20261203

EXTENDED_CHANNELS = ["HPV16", "HPV18", "HPV31", "HPV45", "HPV51", "HPV52", "HPV33_58", "HPV56_59_66", "HPV35_39_68"]
PARTIAL_CHANNELS = ["HPV16", "HPV18", "OTHERS"]
CYTOLOGY = ["NEGATIVE", "ASC-US", "LSIL", "ASC-H", "HSIL", "AGC"]
CYTOLOGY_APP = {"NEGATIVE": "Negativo"}  # as demais têm o mesmo texto no app

# Por desfecho: nome que o app.py v2.3 procura -> arquivo em pipeline-data/
APP_FILES = {
    "nic2": {
        "Modelo_B_coeficientes.csv": "Modelo_B_coeficientes_NIC2.csv",
        "Modelo_B_cutoff.csv": "Modelo_B_cutoff_NIC2.csv",
        "Modelo_Parcial_coeficientes_NIC2.csv": "Modelo_Parcial_coeficientes_NIC2.csv",
        "Modelo_Parcial_cutoff_NIC2.csv": "Modelo_Parcial_cutoff_NIC2.csv",
    },
    "nic3": {
        "Modelo_B_coeficientes_NIC3.csv": "Modelo_B_coeficientes_NIC3.csv",
        "Modelo_B_cutoff_NIC3.csv": "Modelo_B_cutoff_NIC3.csv",
        "Modelo_Parcial_coeficientes_NIC3.csv": "Modelo_Parcial_coeficientes_NIC3.csv",
        "Modelo_Parcial_cutoff_NIC3.csv": "Modelo_Parcial_cutoff_NIC3.csv",
    },
}
OK_FLAGS = {"nic2": ["NIC2_OK", "NIC2_PARCIAL_OK"], "nic3": ["NIC3_OK", "NIC3_PARCIAL_OK"]}


class RecordingNumpy:
    """Substitui o `np` do app.py para registrar o argumento de np.exp (= -preditor linear)."""

    def __init__(self) -> None:
        self.exp_args: list[float] = []

    def __getattr__(self, name: str):
        return getattr(numpy, name)

    def exp(self, x):
        self.exp_args.append(float(x))
        return numpy.exp(x)


def load_app(app_path: Path, data_dir: Path, workdir: Path, outcomes: list[str]):
    for outcome in outcomes:
        for app_name, data_name in APP_FILES[outcome].items():
            shutil.copy(data_dir / data_name, workdir / app_name)
    # O app.py só usa estas duas variáveis do config.py do pipeline.
    version = (data_dir / "VERSION").read_text(encoding="utf-8").strip()
    (workdir / "config.py").write_text(f'MODELO_ATIVO = "Modelo_B"\nPIPELINE_VERSION = "{version}"\n', encoding="utf-8")

    sys.modules["gradio"] = MagicMock(name="gradio")  # só a interface usa o Gradio
    sys.path.insert(0, str(workdir))
    import os

    previous = os.getcwd()
    os.chdir(workdir)
    try:
        spec = importlib.util.spec_from_file_location("app_v2_3", app_path)
        assert spec and spec.loader
        module = types.ModuleType("app_v2_3")
        module.__file__ = str(app_path)
        spec.loader.exec_module(module)  # type: ignore[arg-type]
    finally:
        os.chdir(previous)
    for flag in (f for o in outcomes for f in OK_FLAGS[o]):
        if not getattr(module, flag):
            raise SystemExit(f"app.py não carregou um dos modelos ({flag} = False)")
    return module


def make_cases(outcomes: list[str]) -> list[dict]:
    rng = random.Random(SEED)
    base = {
        "age": 35,
        "parity": 1,
        "cytology": "NEGATIVE",
        "smoking": False,
        "menopause": False,
        "usesContraceptive": True,
        "mode": "extended",
        "extended": {c: False for c in EXTENDED_CHANNELS},
        "partial": {c: False for c in PARTIAL_CHANNELS},
    }

    def variant(**changes) -> dict:
        case = json.loads(json.dumps(base))
        for key, value in changes.items():
            if key in ("extended", "partial"):
                case[key].update(value)
            else:
                case[key] = value
        return case

    inputs: list[dict] = [variant(), variant(mode="partial")]
    # cada canal isolado, nos dois modos
    inputs += [variant(extended={c: True}) for c in EXTENDED_CHANNELS]
    inputs += [variant(mode="partial", partial={c: True}) for c in PARTIAL_CHANNELS]
    # todos os canais
    inputs += [variant(extended={c: True for c in EXTENDED_CHANNELS})]
    inputs += [variant(mode="partial", partial={c: True for c in PARTIAL_CHANNELS})]
    # cada citologia, nos dois modos
    for mode in ("extended", "partial"):
        inputs += [variant(mode=mode, cytology=c) for c in CYTOLOGY]
    # idades e paridades nas bordas, no meio e fora da faixa da coorte
    for mode in ("extended", "partial"):
        inputs += [variant(mode=mode, age=a) for a in (18, 25, 50, 70, 88, 92, 16.5)]
        inputs += [variant(mode=mode, parity=p) for p in (0, 2, 5, 13, 15)]
    # variáveis clínicas binárias
    for key in ("smoking", "menopause"):
        inputs.append(variant(**{key: True}))
    inputs.append(variant(usesContraceptive=False))
    # combinações aleatórias
    while len(inputs) < 250:
        mode = rng.choice(["extended", "partial"])
        inputs.append(
            variant(
                mode=mode,
                age=rng.choice([rng.randint(18, 88), round(rng.uniform(18, 88), 1)]),
                parity=rng.randint(0, 13),
                cytology=rng.choice(CYTOLOGY),
                smoking=rng.random() < 0.3,
                menopause=rng.random() < 0.3,
                usesContraceptive=rng.random() < 0.5,
                extended={c: rng.random() < 0.2 for c in EXTENDED_CHANNELS},
                partial={c: rng.random() < 0.3 for c in PARTIAL_CHANNELS},
            )
        )
    # cada entrada é calculada em cada desfecho pedido: 250 casos por desfecho
    return [{"outcome": outcome, "input": i} for i in inputs for outcome in outcomes]


def run_case(app, recorder: RecordingNumpy, case: dict) -> dict:
    i = case["input"]
    fn = app.calcular_risco_nic2 if case["outcome"] == "nic2" else app.calcular_risco_nic3
    recorder.exp_args.clear()
    out = fn(
        "PT",
        "Parcial (16/18)" if i["mode"] == "partial" else "Estendida",
        i["partial"]["HPV16"],
        i["partial"]["HPV18"],
        i["partial"]["OTHERS"],
        *(i["extended"][c] for c in EXTENDED_CHANNELS),
        CYTOLOGY_APP.get(i["cytology"], i["cytology"]),
        i["age"],
        i["parity"],
        "Sim" if i["smoking"] else "Não",
        "Sim" if i["usesContraceptive"] else "Não",
        "Sim" if i["menopause"] else "Não",
    )
    percent_text, classe, _bar, interpretation = out
    if not percent_text.endswith(" %"):
        raise SystemExit(f"app.py devolveu erro para {case}: {interpretation}")
    if len(recorder.exp_args) != 1:
        raise SystemExit(f"esperada uma chamada a np.exp, houve {len(recorder.exp_args)}")
    lp = -recorder.exp_args[0]
    probability = float(1.0 / (1.0 + numpy.exp(-lp)))
    if f"{probability * 100:.1f} %" != percent_text:
        raise SystemExit(f"probabilidade reconstruída não bate com o app: {probability} vs {percent_text}")
    return {
        "linearPredictor": lp,
        "probability": probability,
        "display": percent_text.removesuffix(" %"),
        "classificationText": classe,
        "interpretation": interpretation,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--app", required=True, type=Path, help="app.py v2.3 do Space, baixado para fora do repositório")
    parser.add_argument("--outcomes", default="nic2,nic3", help="desfechos a gerar, separados por vírgula (padrão: nic2,nic3)")
    parser.add_argument("--data", default=ROOT / "pipeline-data", type=Path)
    parser.add_argument("--out", default=ROOT / "tests" / "fixtures" / "referencia_app_v2_3.json", type=Path)
    args = parser.parse_args()
    outcomes = [o.strip() for o in args.outcomes.split(",") if o.strip()]
    if not outcomes or any(o not in APP_FILES for o in outcomes):
        raise SystemExit(f"--outcomes inválido: {args.outcomes}")

    with tempfile.TemporaryDirectory() as tmp:
        app = load_app(args.app.resolve(), args.data.resolve(), Path(tmp), outcomes)
        recorder = RecordingNumpy()
        app.np = recorder
        cases = make_cases(outcomes)
        for case in cases:
            case["expected"] = run_case(app, recorder, case)

    version = (args.data / "VERSION").read_text(encoding="utf-8").strip()
    payload = {
        "description": "Casos sintéticos calculados pelo app.py v2.3 com os arquivos de pipeline-data/. Gerado por tools/gerar_casos_referencia.py.",
        "pipelineVersion": version,
        "outcomes": outcomes,
        "seed": SEED,
        "cases": cases,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(payload, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(cases)} casos gravados em {args.out}")


if __name__ == "__main__":
    main()
