#!/usr/bin/env python3
"""Roda os testes de navegador do mapa (Python 3 e Node 22, sem instalar nada).

Cada tests/steps/<nome>.json é uma lista de passos para tests/cdp.mjs (as chaves
estão no cabeçalho dele), executada em um navegador novo. Antes de rodar, as
marcas do arquivo são trocadas:
  @ROOT@      a raiz do repositório (file://@ROOT@/index.html)
  "@HELPER@"  o texto de tests/helper.js, que cria o objeto qa na página

Cada tests/http/<nome>.json é um cenário servido por HTTP, com a pasta de dados
do usuário: {"files": {"<arquivo>": <valor JSON, ou texto gravado como está>},
"steps": [passos]}. O app é aberto em uma pasta temporária com esses arquivos, e
valem mais duas marcas:
  @URL@       o endereço da pasta (@URL@/index.html)
  @NAME@      o nome do cenário
GET /__stall/@NAME@/<arquivo> faz as próximas leituras desse arquivo esperarem
(até 60 s); GET /__free solta todas.

O console da página é mostrado, mas não reprova: por file:// toda abertura
registra o bloqueio da leitura de ./chacara.json.

Uso:  python3 tests/run.py [nome…]     (padrão: todos)
Mostra uma linha PASS ou FAIL por arquivo e, no fim, "tests: P passed, F failed".
Saída: 0 se todos passaram, 1 se algum falhou, 2 se o navegador não pôde rodar
(a linha CDP FAILED diz por quê; os testes seguintes não são executados).
"""
import functools
import glob
import http.server
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time

TESTES = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(TESTES)
RESUMO = re.compile(r'CDP: (\d+) ok, \d+ failed')


class SemNavegador(Exception):
    """O cdp.mjs saiu com 2 sem culpa do arquivo: nenhum teste consegue rodar."""


class Pedido(http.server.SimpleHTTPRequestHandler):
    """Arquivos sem cache nem registro, com leituras que podem ficar presas."""
    presos = set()

    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def responder_vazio(self):
        self.send_response(200)
        self.send_header('Content-Length', '0')
        self.end_headers()

    def do_GET(self):
        if self.path.startswith('/__stall/'):
            self.presos.add(self.path[len('/__stall/'):])
            return self.responder_vazio()
        if self.path.startswith('/__free'):
            self.presos.clear()
            return self.responder_vazio()
        esperas = 0
        while self.path.lstrip('/') in self.presos and esperas < 600:
            time.sleep(0.1)
            esperas += 1
        super().do_GET()


class Servidor(http.server.ThreadingHTTPServer):
    def handle_error(self, request, client_address):
        # O navegador fecha com leituras ainda presas: não é erro do teste.
        if not isinstance(sys.exc_info()[1], ConnectionError):
            super().handle_error(request, client_address)


def servir(pasta):
    """Serve a pasta em uma porta livre; devolve o endereço, sem barra no fim."""
    servidor = Servidor(('127.0.0.1', 0), functools.partial(Pedido, directory=pasta))
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    return 'http://127.0.0.1:%d' % servidor.server_address[1]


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
        motivo = next((l for l in linhas if l.startswith('CDP FAILED')), 'CDP FAILED: ' + linhas[-1])
        # Só a recusa dos passos cita o arquivo deles; qualquer outro motivo para a suíte.
        if arquivo in motivo:
            raise ValueError(motivo.replace('CDP FAILED: ', '', 1).replace(arquivo, nome + '.json'))
        raise SemNavegador(motivo)
    resumo = RESUMO.match(linhas[-1])
    if r.returncode == 0 and resumo:
        return True, '%s steps' % resumo.group(1)
    return False, next((l for l in linhas if l.startswith('XX')), linhas[-1])


def montar_pasta(pasta, arquivos):
    """Pasta do cenário: os arquivos dele e links para o app do repositório."""
    os.mkdir(pasta)
    for item in ('index.html', 'js', 'css'):
        os.symlink(os.path.join(RAIZ, item), os.path.join(pasta, item))
    for arquivo, valor in arquivos.items():
        with open(os.path.join(pasta, arquivo), 'w', encoding='utf-8') as f:
            f.write(valor if isinstance(valor, str) else json.dumps(valor, ensure_ascii=False))


def rodar_arquivo(nome, caminho, temp, endereco):
    marcas = {'@ROOT@': RAIZ}
    passos = ler(caminho)
    if os.path.basename(os.path.dirname(caminho)) == 'http':
        cenario = json.loads(passos)
        montar_pasta(os.path.join(temp, nome), cenario['files'])
        passos = json.dumps(cenario['steps'], ensure_ascii=False)
        marcas.update({'@URL@': '%s/%s' % (endereco, nome), '@NAME@': nome})
    return rodar_passos(nome, trocar_marcas(passos, marcas), temp)


def achar(nomes):
    """Pares (nome, caminho) a rodar; caminho None quando o nome não existe."""
    todos = [c for pasta in ('steps', 'http')
             for c in sorted(glob.glob(os.path.join(glob.escape(TESTES), pasta, '*.json')))]
    pares = [(os.path.splitext(os.path.basename(c))[0], c) for c in todos]
    if not nomes:
        return pares
    return [par for nome in dict.fromkeys(nomes)
            for par in ([p for p in pares if p[0] == nome] or [(nome, None)])]


def main():
    temp = tempfile.mkdtemp(prefix='mapa-testes-')
    passou = falhou = 0
    sem_navegador = None
    try:
        endereco = servir(temp)
        for nome, caminho in achar(sys.argv[1:]):
            try:
                ok, detalhe = rodar_arquivo(nome, caminho, temp, endereco) if caminho else (False, 'no such test')
            except SemNavegador as e:
                sem_navegador = str(e)
                ok, detalhe = False, sem_navegador
            except (OSError, ValueError, KeyError) as e:
                ok, detalhe = False, 'bad test file: %s' % e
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
