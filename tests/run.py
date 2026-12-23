#!/usr/bin/env python3
"""Roda os testes de navegador do mapa (Python 3 e Node 22, sem instalar nada).

Cada tests/steps/<nome>.json é uma lista de passos para tests/cdp.mjs (as chaves
estão no cabeçalho dele), executada em um navegador novo. Antes de rodar, as
marcas do arquivo são trocadas:
  @ROOT@      a raiz do repositório (file://@ROOT@/index.html)
  "@HELPER@"  o texto de tests/helper.js, que cria o objeto qa na página

O console da página é mostrado, mas não reprova: por file:// toda abertura
registra o bloqueio da leitura de ./chacara.json.

Uso:  python3 tests/run.py [nome…]     (padrão: todos)
Mostra uma linha PASS ou FAIL por arquivo e, no fim, "tests: P passed, F failed".
Saída: 0 se todos passaram, 1 se algum falhou, 2 se o navegador não pôde rodar
(a linha CDP FAILED diz por quê; os testes seguintes não são executados).
"""
import glob
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

TESTES = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(TESTES)
RESUMO = re.compile(r'CDP: (\d+) ok, \d+ failed')


class SemNavegador(Exception):
    """O cdp.mjs saiu com 2: nenhum teste consegue rodar."""


def ler(caminho):
    with open(caminho, encoding='utf-8') as f:
        return f.read()


def trocar_marcas(passos, marcas):
    """Texto JSON dos passos com cada marca trocada pelo seu valor."""
    texto = passos.replace('"@HELPER@"', json.dumps(ler(os.path.join(TESTES, 'helper.js'))))
    for marca, valor in marcas.items():
        texto = texto.replace(marca, json.dumps(valor)[1:-1])
    return texto


def rodar_passos(nome, passos, temp):
    """Roda os passos no cdp.mjs; devolve (passou, detalhe da linha)."""
    arquivo = os.path.join(temp, nome + '.steps.json')
    with open(arquivo, 'w', encoding='utf-8') as f:
        f.write(passos)
    try:
        r = subprocess.run(['node', os.path.join(TESTES, 'cdp.mjs'), arquivo, '--console', 'show'],
                           stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding='utf-8', errors='replace')
    except OSError as e:
        raise SemNavegador('CDP FAILED: %s' % e)
    linhas = r.stdout.strip().split('\n')
    if r.returncode == 2:
        raise SemNavegador(next((l for l in linhas if l.startswith('CDP FAILED')), 'CDP FAILED: ' + linhas[-1]))
    resumo = RESUMO.match(linhas[-1])
    if r.returncode == 0 and resumo:
        return True, '%s steps' % resumo.group(1)
    return False, next((l for l in linhas if l.startswith('XX')), linhas[-1])


def rodar_arquivo(caminho, temp):
    nome = os.path.splitext(os.path.basename(caminho))[0]
    return rodar_passos(nome, trocar_marcas(ler(caminho), {'@ROOT@': RAIZ}), temp)


def achar(nomes):
    """Pares (nome, caminho) a rodar; caminho None quando o nome não existe."""
    todos = sorted(glob.glob(os.path.join(glob.escape(TESTES), 'steps', '*.json')))
    pares = [(os.path.splitext(os.path.basename(c))[0], c) for c in todos]
    if not nomes:
        return pares
    return [par for nome in nomes
            for par in ([p for p in pares if p[0] == nome] or [(nome, None)])]


def main():
    temp = tempfile.mkdtemp(prefix='mapa-testes-')
    passou = falhou = 0
    sem_navegador = None
    try:
        for nome, caminho in achar(sys.argv[1:]):
            try:
                ok, detalhe = rodar_arquivo(caminho, temp) if caminho else (False, 'no such test')
            except SemNavegador as e:
                sem_navegador = str(e)
                ok, detalhe = False, sem_navegador
            passou += ok
            falhou += not ok
            print('%s %s · %s' % ('PASS' if ok else 'FAIL', nome, detalhe), flush=True)
            if sem_navegador:
                print(sem_navegador)
                break
    finally:
        shutil.rmtree(temp, ignore_errors=True)
    print('tests: %d passed, %d failed' % (passou, falhou))
    return 2 if sem_navegador else 1 if falhou else 0


if __name__ == '__main__':
    sys.exit(main())
