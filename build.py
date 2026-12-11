#!/usr/bin/env python3
"""Gera um arquivo único e autossuficiente a partir dos fontes.

Lê index.html, embute os css/*.css, os js/*.js e os fragmentos de interface
js/ui/*.js na mesma ordem em que aparecem lá, e grava mapa-chacara.html — um
HTML só, que abre com dois cliques e pode ser copiado ou enviado sozinho.

Uso:  python3 build.py
"""
import io
import os
import re
import sys

RAIZ = os.path.dirname(os.path.abspath(__file__))
ENTRADA = os.path.join(RAIZ, 'index.html')
SAIDA = os.path.join(RAIZ, 'mapa-chacara.html')

AVISO = ('<!-- Arquivo gerado por build.py a partir de index.html, css/ e js/.\n'
         '     Não edite aqui: mexa nos fontes e rode "python3 build.py". -->\n')


def ler(caminho):
    with io.open(os.path.join(RAIZ, caminho), encoding='utf-8') as f:
        return f.read()


def proteger(texto, fechamento):
    """Impede que um </script> ou </style> dentro do código encerre a tag."""
    return re.sub(fechamento, lambda m: m.group(0).replace('/', r'\/', 1), texto,
                  flags=re.IGNORECASE)


def main():
    html = ler('index.html')
    embutidos = []

    def trocar_css(m):
        caminho = m.group(1)
        embutidos.append(caminho)
        css = proteger(ler(caminho), r'</\s*style')
        return '<style>\n%s\n</style>' % css.strip()

    def trocar_js(m):
        caminho = m.group(1)
        embutidos.append(caminho)
        js = proteger(ler(caminho), r'</\s*script')
        return '<script>\n%s\n</script>' % js.strip()

    html, n_css = re.subn(r'<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>', trocar_css, html)
    html, n_js = re.subn(r'<script src="([^"]+)"></script>', trocar_js, html)

    if not n_css or not n_js:
        print('erro: não encontrei os arquivos ligados em index.html', file=sys.stderr)
        return 1

    html = html.replace('<!DOCTYPE html>', '<!DOCTYPE html>\n' + AVISO, 1)

    with io.open(SAIDA, 'w', encoding='utf-8', newline='\n') as f:
        f.write(html)

    tamanho = os.path.getsize(SAIDA) / 1024.0
    print('mapa-chacara.html gerado — %.0f KB, %d arquivo(s) embutido(s):' % (tamanho, len(embutidos)))
    for c in embutidos:
        print('  ' + c)
    return 0


if __name__ == '__main__':
    sys.exit(main())
