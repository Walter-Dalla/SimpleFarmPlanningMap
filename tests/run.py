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
Com "base": "<nome>", a pasta do cenário começa como tests/fixtures/<nome>.json
({"<arquivo>": <valor JSON>}), e "files" diz só o que muda: um objeto é um JSON
merge patch (RFC 7396) sobre o arquivo da base, ou o arquivo inteiro se ela não o
tem; um texto é gravado como está; null tira o arquivo. Nesse patch, null apaga a
chave e uma lista substitui a lista inteira. Nos passos,
  {"@fixture": "<arquivo>", "patch": {…}}
vira esse arquivo da base com o patch aplicado ("patch" é opcional e pode ter
outros "@fixture"). Um valor de "storage" que não é texto é gravado como JSON.

GET /__stall/@NAME@/<arquivo> faz as próximas leituras desse arquivo esperarem
(até 60 s); GET /__free/@NAME@ solta as desse cenário, e GET /__free solta todas.

O console da página é mostrado, mas não reprova: por file:// toda abertura
registra o bloqueio da leitura de ./chacara.json.

Uso:  python3 tests/run.py [--jobs N] [--page <arquivo>] [nome…]     (padrão: todos, um por vez)
  --jobs N    roda N arquivos ao mesmo tempo; as linhas saem na mesma ordem
  --page <arquivo>  abre essa página da raiz no lugar de index.html: vale para todo
              @ROOT@/index.html e @URL@/index.html dos passos, e a pasta de um
              cenário tem só ela, sem js/ nem css/ (ex.: mapa-chacara.html)
Mostra uma linha PASS ou FAIL por arquivo e, no fim, "tests: P passed, F failed".
Um arquivo que não termina em 120 s falha com "timeout", e os seguintes rodam.
Saída: 0 se todos passaram, 1 se algum falhou, 2 se o navegador não pôde rodar
(a linha CDP FAILED diz por quê; os testes seguintes não são executados) ou se
a chamada tem uma opção inválida.
"""
import argparse
import concurrent.futures
import functools
import glob
import http.server
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time

TESTES = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(TESTES)
PAGINA = 'index.html'
RESUMO = re.compile(r'CDP: (\d+) ok, \d+ failed')
PRAZO = 120  # segundos por arquivo; uma leitura presa pelo servidor dura até 60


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
            nome = self.path[len('/__free'):].strip('/')
            for preso in list(self.presos):
                if not nome or preso.startswith(nome + '/'):
                    self.presos.discard(preso)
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


def encerrar(processo):
    """Mata o navegador que o cdp.mjs abriu e espera o cdp.mjs sair.

    O navegador roda em um grupo próprio e sobreviveria a um kill só no node; sem
    ele, o cdp.mjs termina sozinho e apaga a pasta de perfil."""
    try:
        lista = subprocess.run(['ps', '-A', '-o', 'pid=,ppid='], stdout=subprocess.PIPE, encoding='utf-8').stdout
        for linha in lista.splitlines():
            pid, pai = map(int, linha.split())
            if pai == processo.pid:
                try:
                    os.killpg(pid, signal.SIGKILL)
                except OSError:
                    pass  # já saiu
        processo.communicate(timeout=10)
    except subprocess.TimeoutExpired:
        pass
    finally:
        processo.kill()
        processo.communicate()


def rodar_passos(nome, passos, temp):
    """Roda os passos no cdp.mjs; devolve (passou, detalhe da linha)."""
    # Pasta própria: tests/steps/ e tests/http/ podem ter o mesmo nome, e rodar ao mesmo tempo.
    arquivo = os.path.join(tempfile.mkdtemp(prefix='passos-', dir=temp), nome + '.steps.json')
    with open(arquivo, 'w', encoding='utf-8') as f:
        f.write(passos)
    try:
        processo = subprocess.Popen(['node', os.path.join(TESTES, 'cdp.mjs'), arquivo, '--console', 'show'],
                                    stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding='utf-8', errors='replace')
    except OSError as e:
        raise SemNavegador('CDP FAILED: %s' % e)
    try:
        saida = processo.communicate(timeout=PRAZO)[0]
    except subprocess.TimeoutExpired:
        encerrar(processo)
        return False, 'timeout after %d s' % PRAZO
    linhas = saida.strip().split('\n')
    if processo.returncode == 2:
        motivo = next((l for l in linhas if l.startswith('CDP FAILED')), 'CDP FAILED: ' + linhas[-1])
        # Só a recusa dos passos cita o arquivo deles; qualquer outro motivo para a suíte.
        if arquivo in motivo:
            raise ValueError(motivo.replace('CDP FAILED: ', '', 1).replace(arquivo, nome + '.json'))
        raise SemNavegador(motivo)
    resumo = RESUMO.match(linhas[-1])
    if processo.returncode == 0 and resumo:
        return True, '%s steps' % resumo.group(1)
    return False, next((l for l in linhas if l.startswith('XX')), linhas[-1])


def aplicar_patch(valor, patch):
    """JSON merge patch (RFC 7396): devolve o valor novo, sem mudar o original."""
    if not isinstance(patch, dict):
        return patch
    novo = dict(valor) if isinstance(valor, dict) else {}
    for chave, v in patch.items():
        if v is None:
            novo.pop(chave, None)
        else:
            novo[chave] = aplicar_patch(novo.get(chave), v)
    return novo


def ler_base(nome):
    """Arquivos de tests/fixtures/<nome>.json: {"<arquivo>": <valor JSON>}."""
    caminho = os.path.join(TESTES, 'fixtures', '%s.json' % nome)
    if not os.path.isfile(caminho):
        raise ValueError('no such fixture: %s' % nome)
    base = json.loads(ler(caminho))
    if not isinstance(base, dict):
        raise ValueError('fixture %s: expected {"<file>": <value>}' % nome)
    return base


def juntar_arquivos(base, arquivos):
    """Arquivos da pasta do cenário: os da base com as mudanças de "files"."""
    juntos = dict(base)
    for arquivo, valor in arquivos.items():
        if valor is None:
            juntos.pop(arquivo, None)
        else:
            juntos[arquivo] = aplicar_patch(base[arquivo], valor) if arquivo in base else valor
    return juntos


def trocar_fixtures(valor, base):
    """O valor com cada {"@fixture": …} trocado pelo arquivo da base, com o patch dele."""
    if isinstance(valor, list):
        return [trocar_fixtures(v, base) for v in valor]
    if not isinstance(valor, dict):
        return valor
    if '@fixture' not in valor:
        return {chave: trocar_fixtures(v, base) for chave, v in valor.items()}
    arquivo = valor['@fixture']
    if base is None:
        raise ValueError('"@fixture" needs the "base" of the scenario')
    if not isinstance(arquivo, str) or arquivo not in base or set(valor) - {'@fixture', 'patch'}:
        raise ValueError('bad "@fixture": %s' % json.dumps(valor, ensure_ascii=False)[:200])
    if 'patch' not in valor:
        return base[arquivo]
    return aplicar_patch(base[arquivo], trocar_fixtures(valor['patch'], base))


def preparar_passos(passos, base):
    """Passos do cenário com os "@fixture" trocados; o cdp.mjs só aceita texto em "storage"."""
    passos = trocar_fixtures(passos, base)
    for passo in passos:
        if isinstance(passo, dict) and isinstance(passo.get('storage'), dict):
            passo['storage'] = {chave: v if isinstance(v, str) else json.dumps(v, ensure_ascii=False)
                                for chave, v in passo['storage'].items()}
    return passos


def montar_pasta(pasta, arquivos, pagina):
    """Pasta do cenário: os arquivos dele e links para o app do repositório."""
    os.mkdir(pasta)
    # Arquivos antes dos links: um cenário com "index.html" falha em vez de gravar no repositório.
    for arquivo, valor in arquivos.items():
        with open(os.path.join(pasta, arquivo), 'w', encoding='utf-8') as f:
            f.write(valor if isinstance(valor, str) else json.dumps(valor, ensure_ascii=False))
    # Outra página tem de funcionar sozinha, como a gerada por build.py.
    for item in ((PAGINA, 'js', 'css') if pagina == PAGINA else (pagina,)):
        os.symlink(os.path.join(RAIZ, item), os.path.join(pasta, item))


def rodar_arquivo(nome, caminho, temp, endereco, pagina):
    # O endereço da página vem antes da marca que ele contém: a troca segue esta ordem.
    marcas = {'@ROOT@/' + PAGINA: '%s/%s' % (RAIZ, pagina), '@ROOT@': RAIZ}
    passos = ler(caminho)
    if os.path.basename(os.path.dirname(caminho)) == 'http':
        cenario = json.loads(passos)
        if not (isinstance(cenario, dict) and isinstance(cenario.get('files'), dict)
                and isinstance(cenario.get('steps'), list)):
            raise ValueError('expected {"files": {…}, "steps": […]}')
        base = ler_base(cenario['base']) if 'base' in cenario else None
        arquivos = cenario['files'] if base is None else juntar_arquivos(base, cenario['files'])
        montar_pasta(os.path.join(temp, nome), arquivos, pagina)
        passos = json.dumps(preparar_passos(cenario['steps'], base), ensure_ascii=False)
        url = '%s/%s' % (endereco, nome)
        marcas.update({'@URL@/' + PAGINA: '%s/%s' % (url, pagina), '@URL@': url, '@NAME@': nome})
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


def inteiro_positivo(texto):
    try:
        valor = int(texto)
    except ValueError:
        valor = 0
    if valor < 1:
        raise argparse.ArgumentTypeError('expected an integer of 1 or more, not %r' % texto)
    return valor


def pagina_da_raiz(nome):
    if os.path.basename(nome) != nome or not os.path.isfile(os.path.join(RAIZ, nome)):
        raise argparse.ArgumentTypeError('no such file at the repository root: %r' % nome)
    return nome


def ler_argumentos():
    parser = argparse.ArgumentParser(prog='tests/run.py', description='Roda os testes de navegador do mapa.')
    parser.add_argument('--jobs', metavar='N', type=inteiro_positivo, default=1, help='arquivos ao mesmo tempo (padrão: 1)')
    parser.add_argument('--page', metavar='arquivo', type=pagina_da_raiz, default=PAGINA, help='página da raiz a abrir (padrão: %s)' % PAGINA)
    parser.add_argument('nomes', metavar='nome', nargs='*', help='testes a rodar (padrão: todos)')
    return parser.parse_args()


def main():
    args = ler_argumentos()
    temp = tempfile.mkdtemp(prefix='mapa-testes-')
    passou = falhou = 0
    sem_navegador = None
    parar = threading.Event()  # ligado, os arquivos ainda na fila não rodam

    def rodar(par):
        """(passou, detalhe, faltou navegador) do arquivo; None se a execução já parou."""
        nome, caminho = par
        if parar.is_set():
            return None
        try:
            return (*rodar_arquivo(nome, caminho, temp, endereco, args.page), False) if caminho else (False, 'no such test', False)
        except SemNavegador as e:
            parar.set()
            return False, str(e), True
        except (OSError, ValueError) as e:
            return False, 'bad test file: %s' % e, False

    try:
        endereco = servir(temp)
        pares = achar(args.nomes)
        with concurrent.futures.ThreadPoolExecutor(args.jobs) as fila:
            try:
                for (nome, _), resultado in zip(pares, fila.map(rodar, pares)):
                    # Pulado: com mais de um job pode vir antes do que parou a execução, que ainda está por sair.
                    if resultado is None:
                        continue
                    ok, detalhe, faltou = resultado
                    passou += ok
                    falhou += not ok
                    print('%s %s · %s' % ('PASS' if ok else 'FAIL', nome, detalhe), flush=True)
                    if faltou:
                        sem_navegador = detalhe
                        print(sem_navegador)
                        break
            finally:
                parar.set()
    finally:
        shutil.rmtree(temp, ignore_errors=True)
    print('tests: %d passed, %d failed' % (passou, falhou))
    return 2 if sem_navegador else 1 if falhou else 0


if __name__ == '__main__':
    sys.exit(main())
