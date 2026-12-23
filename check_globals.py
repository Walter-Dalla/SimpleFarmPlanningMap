#!/usr/bin/env python3
"""Confere os nomes globais dos scripts ligados em index.html.

Todos os js/*.js e js/ui/*.js dividem o mesmo escopo: um nome declarado em dois
arquivos troca o primeiro pelo segundo sem aviso, ou derruba o script. Lê os
<script src> de index.html na ordem de carga e junta, em cada arquivo, os nomes
declarados na coluna 0 por function, async function, class, const, let e var.
Mostra uma linha DUPLICATE por nome repetido e uma linha MISSING por arquivo que
existe na pasta e nenhum <script> carrega.

Limite conhecido: não enxerga declaração fora da coluna 0 (inclusive a
continuação de um const em outra linha) nem desestruturação (const { a } = b).

Uso:  python3 check_globals.py [raiz]     (padrão: a pasta deste script)
Saída: 0 sem problemas, 1 com DUPLICATE ou MISSING, 2 se não conseguiu ler.
"""
import glob
import io
import os
import re
import sys

NOME = re.compile(r'[A-Za-z_$][\w$]*')
FUNCAO_OU_CLASSE = re.compile(r'(?:(?:async\s+)?function\b\s*\*?|class\b)\s*([A-Za-z_$][\w$]*)')
VARIAVEL = re.compile(r'(?:const|let|var)\s+(.*)')


def ler(raiz, caminho):
    with io.open(os.path.join(raiz, caminho), encoding='utf-8') as f:
        return f.read()


def nomes_da_lista(resto):
    """Nomes de "a = 1, b = [2, 3];": só a vírgula fora de colchetes, chaves,
    parênteses e textos começa outro nome."""
    nomes, fundo, espera, i = [], 0, True, 0
    while i < len(resto):
        c = resto[i]
        if c in '\'"`':
            i += 1
            while i < len(resto) and resto[i] != c:
                i += 2 if resto[i] == '\\' else 1
            espera = False
        elif resto.startswith('//', i) or (c == ';' and fundo == 0):
            break
        elif c in '([{':
            fundo += 1
            espera = False
        elif c in ')]}':
            fundo -= 1
        elif c == ',' and fundo == 0:
            espera = True
        elif espera and not c.isspace():
            m = NOME.match(resto, i)
            if m:
                nomes.append(m.group(0))
                i = m.end() - 1
            espera = False
        i += 1
    return nomes


def nomes_da_linha(linha):
    m = FUNCAO_OU_CLASSE.match(linha)
    if m:
        return [m.group(1)]
    m = VARIAVEL.match(linha)
    return nomes_da_lista(m.group(1)) if m else []


def main():
    raiz = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__)))
    onde = {}
    try:
        scripts = re.findall(r'<script src="([^"]+)"></script>', ler(raiz, 'index.html'))
        for caminho in scripts:
            for num, linha in enumerate(ler(raiz, caminho).split('\n'), 1):
                for nome in nomes_da_linha(linha):
                    onde.setdefault(nome, []).append('%s:%d' % (caminho, num))
    except (OSError, UnicodeDecodeError) as e:
        print('erro: não consegui ler os fontes: %s' % e, file=sys.stderr)
        return 2

    repetidos = sorted(nome for nome in onde if len(onde[nome]) > 1)
    na_pasta = [os.path.relpath(p, raiz).replace(os.sep, '/')
                for padrao in (('js', '*.js'), ('js', 'ui', '*.js'))
                for p in glob.glob(os.path.join(glob.escape(raiz), *padrao))]
    faltando = sorted(set(na_pasta) - set(scripts))

    for nome in repetidos:
        print('DUPLICATE %s: %s' % (nome, ', '.join(onde[nome])))
    for caminho in faltando:
        print('MISSING %s: not loaded by index.html' % caminho)
    print('check_globals: %d script(s), %d name(s), %d duplicate(s), %d missing'
          % (len(scripts), len(onde), len(repetidos), len(faltando)))
    return 1 if repetidos or faltando else 0


if __name__ == '__main__':
    sys.exit(main())
