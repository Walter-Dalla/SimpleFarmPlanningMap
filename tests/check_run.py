#!/usr/bin/env python3
"""Confere que tests/run.py reprova quando deve (o caminho vermelho do runner).

Copia o runner para uma pasta temporária com testes ruins de propósito e compara
as linhas e o código de saída. Fica fora de tests/run.py: os testes ruins nunca
entram na suíte.

Uso:  python3 tests/check_run.py
Saída: 0 se o runner se comporta como esperado, 1 se não (mostra a diferença).
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

TESTES = os.path.dirname(os.path.abspath(__file__))
LER = "fetch('@URL@/%s').then(r => r.ok ? r.json() : r.status)"
BOM = [{'eval': '1 + 1', 'expect': 2}]
# Cada lado prende a própria leitura e só o outro a solta: passa se os dois estão abertos juntos.
# Quem foi solto solta o outro mais uma vez antes de sair, e o outro já tinha prendido a dele.
ENCONTRO = """(async () => {
  await fetch('/__stall/@NAME@/x');
  let solto = false;
  fetch('/@NAME@/x').then(() => { solto = true; });
  while (!solto) { await fetch('/__free/%s'); await new Promise(r => setTimeout(r, 100)); }
  await fetch('/__free/%s');
  return 1;
})()"""
ARQUIVOS = {
    '../index.html': '<!doctype html><title>index</title>',
    '../pagina.html': '<!doctype html><title>pagina</title>',
    'steps/bom.json': BOM,
    'steps/errado.json': [{'eval': '1 + 1', 'expect': 3}],
    'steps/json-ruim.json': '[{',
    'steps/chave-ruim.json': [{'nada': 1}],
    'steps/preso.json': [{'eval': 'new Promise(() => {})'}],
    'steps/pagina.json': [{'goto': 'file://@ROOT@/index.html'},
                          {'eval': "location.pathname.endsWith('pagina.html')", 'expect': True}],
    'fixtures/f.json': {'mapa.json': {'a': 1, 'b': {'c': 1, 'd': 2}, 'l': [1, 2]}, 'igual.json': {'x': 1}, 'fora.json': {}},
    'http/base-patch.json': {
        'base': 'f',
        'files': {'mapa.json': {'b': {'c': None, 'd': 3}, 'l': [{'n': None}]}, 'fora.json': None,
                  'novo.json': {'n': None}, 'texto.json': '[7]'},
        'steps': [{'goto': '@URL@/index.html'},
                  {'eval': LER % 'mapa.json', 'expect': {'a': 1, 'b': {'d': 3}, 'l': [{'n': None}]}},
                  {'eval': LER % 'igual.json', 'expect': {'x': 1}},
                  {'eval': LER % 'fora.json', 'expect': 404},
                  {'eval': LER % 'novo.json', 'expect': {'n': None}},
                  {'eval': LER % 'texto.json', 'expect': [7]}]},
    'http/base-storage.json': {
        'base': 'f', 'files': {'mapa.json': {'a': 9}},
        'steps': [{'storage': {'k': {'@fixture': 'mapa.json', 'patch': {'b': None, 'l': [{'@fixture': 'igual.json'}]}},
                               't': 'texto'}},
                  {'goto': '@URL@/index.html'},
                  {'eval': "JSON.parse(localStorage.getItem('k'))", 'expect': {'a': 1, 'l': [{'x': 1}]}},
                  {'eval': "localStorage.getItem('t')", 'expect': 'texto'}]},
    'http/base-ruim.json': {'base': 'nada', 'files': {}, 'steps': BOM},
    'http/fixture-ruim.json': {'base': 'f', 'files': {}, 'steps': [{'storage': {'k': {'@fixture': 'nada.json'}}}]},
    'http/fixture-sem-base.json': {'files': {}, 'steps': [{'storage': {'k': {'@fixture': 'mapa.json'}}}]},
    # Endereço relativo: '@URL@/index.html' viraria a própria pagina.html.
    'http/pagina-http.json': {'files': {}, 'steps': [
        {'goto': '@URL@/index.html'},
        {'eval': "location.pathname.endsWith('/pagina-http/pagina.html')", 'expect': True},
        {'eval': "fetch('index.html').then(r => r.status)", 'expect': 404}]},
    # Lento, o prazo de 1 s só deixaria de ver uma leitura solta: nunca reprova sem motivo.
    'http/solta-so-o-seu.json': {'files': {}, 'steps': [
        {'goto': '@URL@/index.html'},
        {'eval': "Promise.all(['@NAME@', '@NAME@-outro'].map(n => fetch('/__stall/' + n + '/x'))).then(() => 1)", 'expect': 1},
        {'eval': "(window.outro = fetch('/@NAME@-outro/x').then(r => r.status), fetch('/__free/@NAME@').then(r => r.status))",
         'expect': 200},
        {'eval': "fetch('/@NAME@/x').then(r => r.status)", 'expect': 404},
        {'eval': "Promise.race([window.outro, new Promise(r => setTimeout(() => r('presa'), 1000))])", 'expect': 'presa'},
        {'eval': "fetch('/__free').then(() => window.outro)", 'expect': 404}]},
    'http/encontro-a.json': {'files': {}, 'steps': [
        {'goto': '@URL@/index.html'}, {'eval': ENCONTRO % ('encontro-b', 'encontro-b'), 'expect': 1}]},
    'http/encontro-b.json': {'files': {}, 'steps': [
        {'goto': '@URL@/index.html'}, {'eval': ENCONTRO % ('encontro-a', 'encontro-a'), 'expect': 1}]},
    'http/lista.json': BOM,
    'http/files-ruim.json': {'files': [], 'steps': BOM},
}
VERMELHOS = ['errado', 'nao-existe', 'json-ruim', 'chave-ruim', 'lista', 'files-ruim', 'bom']
LINHAS_VERMELHOS = [
    r'FAIL errado · XX 1 eval .*expected 3', r'FAIL nao-existe · no such test',
    r'FAIL json-ruim · bad test file: .+', r'FAIL chave-ruim · bad test file: .+',
    r'FAIL lista · bad test file: .+', r'FAIL files-ruim · bad test file: .+',
    r'PASS bom · 1 steps', r'tests: 1 passed, 6 failed']
LINHAS_PRESO = [r'FAIL preso · timeout after 5 s', r'FAIL nao-existe · no such test', r'tests: 0 passed, 2 failed']
LINHAS_SEM_NAVEGADOR = [r'FAIL bom · CDP FAILED: .+', r'CDP FAILED: .+', r'tests: 0 passed, 1 failed']
# (argumentos, prazo por arquivo em segundos, CHROME, linhas esperadas como regex, saída)
CASOS = [
    (VERMELHOS, 120, None, LINHAS_VERMELHOS, 1),
    (['--jobs', '3'] + VERMELHOS, 120, None, LINHAS_VERMELHOS, 1),
    (['bom'], 120, None, [r'PASS bom · 1 steps', r'tests: 1 passed, 0 failed'], 0),
    (['preso', 'nao-existe'], 5, None, LINHAS_PRESO, 1),
    (['--jobs', '2', 'preso', 'nao-existe'], 5, None, LINHAS_PRESO, 1),
    (['bom', 'errado'], 120, '/nao/existe', LINHAS_SEM_NAVEGADOR, 2),
    (['--jobs', '2', 'bom', 'errado'], 120, '/nao/existe', LINHAS_SEM_NAVEGADOR, 2),
    # Prazo abaixo dos 60 s em que o servidor solta sozinho uma leitura presa.
    (['--jobs', '2', 'encontro-a', 'encontro-b'], 50, None,
     [r'PASS encontro-a · 2 steps', r'PASS encontro-b · 2 steps', r'tests: 2 passed, 0 failed'], 0),
    (['--jobs', '0', 'bom'], 120, None, [r'usage: .+', r'.+ error: argument --jobs: .+'], 2),
    (['--page', 'pagina.html', 'pagina'], 120, None, [r'PASS pagina · 2 steps', r'tests: 1 passed, 0 failed'], 0),
    (['--page', 'pagina.html', 'pagina-http'], 120, None, [r'PASS pagina-http · 3 steps', r'tests: 1 passed, 0 failed'], 0),
    (['--page', 'nao-existe.html', 'pagina'], 120, None, [r'usage: .+', r'.+ error: argument --page: .+'], 2),
    (['solta-so-o-seu'], 120, None, [r'PASS solta-so-o-seu · 6 steps', r'tests: 1 passed, 0 failed'], 0),
    (['base-patch', 'base-storage', 'base-ruim', 'fixture-ruim', 'fixture-sem-base'], 120, None,
     [r'PASS base-patch · 6 steps', r'PASS base-storage · 4 steps', r'FAIL base-ruim · bad test file: .+',
      r'FAIL fixture-ruim · bad test file: .+', r'FAIL fixture-sem-base · bad test file: .+',
      r'tests: 2 passed, 3 failed'], 1),
]


def rodar(copia, perfis, argumentos, prazo, chrome):
    codigo = 'import sys; sys.path.insert(0, %r); import run; run.PRAZO = %d; sys.exit(run.main())' % (copia, prazo)
    # O cdp.mjs cria o perfil do navegador em TMPDIR: assim se acha o que ele deixou vivo.
    ambiente = dict(os.environ, TMPDIR=perfis, PYTHONIOENCODING='utf-8', COLUMNS='200')
    if chrome:
        ambiente['CHROME'] = chrome
    r = subprocess.run([sys.executable, '-c', codigo] + argumentos, env=ambiente,
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding='utf-8')
    return r.stdout.strip().split('\n'), r.returncode


def main():
    temp = tempfile.mkdtemp(prefix='mapa-check-')
    erros = []
    try:
        copia, perfis = os.path.join(temp, 'tests'), os.path.join(temp, 'perfis')
        for pasta in (os.path.join(copia, 'steps'), os.path.join(copia, 'http'), os.path.join(copia, 'fixtures'), perfis):
            os.makedirs(pasta)
        for arquivo in ('run.py', 'cdp.mjs', 'helper.js'):
            shutil.copy(os.path.join(TESTES, arquivo), copia)
        for arquivo, valor in ARQUIVOS.items():
            with open(os.path.join(copia, arquivo), 'w', encoding='utf-8') as f:
                f.write(valor if isinstance(valor, str) else json.dumps(valor))
        for argumentos, prazo, chrome, esperadas, saida in CASOS:
            linhas, codigo = rodar(copia, perfis, argumentos, prazo, chrome)
            if codigo != saida or len(linhas) != len(esperadas) or not all(map(re.fullmatch, esperadas, linhas)):
                erros.append('%s: exit %d, expected %d\n%s' % (' '.join(argumentos), codigo, saida, '\n'.join(linhas)))
        vivos = subprocess.run(['ps', '-A', '-ww', '-o', 'pid=,args='], stdout=subprocess.PIPE,
                               encoding='utf-8', errors='replace').stdout
        erros += ['still running: ' + l.strip() for l in vivos.splitlines() if perfis in l]
    finally:
        shutil.rmtree(temp, ignore_errors=True)
    for erro in erros:
        print('FAIL ' + erro)
    print('check_run: %d case(s), %d problem(s)' % (len(CASOS), len(erros)))
    return 1 if erros else 0


if __name__ == '__main__':
    sys.exit(main())
