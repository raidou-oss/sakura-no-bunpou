#!/usr/bin/env python3
"""Compile les fiches de grammaire (tools/grammar_notes/*.txt) en data/grammar_notes.json.

Format d'une ligne : id || construction || explication || piège (facultatif)
Le japonais peut porter des furigana : 漢字（かんじ）. Les lignes qui commencent par # sont ignorées.
Usage : python3 tools/build_grammar_notes.py
"""
import glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
grammar = {g['id']: g for g in json.load(open(os.path.join(ROOT, 'data', 'grammar.json'), encoding='utf-8'))}
notes, errors = {}, []
for path in sorted(glob.glob(os.path.join(ROOT, 'tools', 'grammar_notes', '*.txt'))):
    for n, line in enumerate(open(path, encoding='utf-8'), 1):
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        parts = [p.strip() for p in line.split('||')]
        where = f'{os.path.basename(path)}:{n}'
        if len(parts) not in (3, 4):
            errors.append(f'{where} : 3 ou 4 champs attendus, {len(parts)} trouvés'); continue
        try:
            gid = int(parts[0])
        except ValueError:
            errors.append(f'{where} : identifiant invalide « {parts[0]} »'); continue
        if gid not in grammar:
            errors.append(f'{where} : le point {gid} n’existe pas'); continue
        if gid in notes:
            errors.append(f'{where} : le point {gid} a déjà une fiche'); continue
        for p in parts[1:]:
            if p.count('（') != p.count('）'):
                errors.append(f'{where} : parenthèses de furigana déséquilibrées')
        notes[gid] = [parts[1], parts[2]] + ([parts[3]] if len(parts) == 4 and parts[3] else [])
if errors:
    print('\n'.join(errors)); sys.exit(1)
missing = {lv: [g['id'] for g in grammar.values() if g['lv'] == lv and g['id'] not in notes] for lv in ('N5', 'N4', 'N3')}
for lv, ids in missing.items():
    if ids: print(f'{lv} sans fiche : {ids}')
json.dump({str(k): v for k, v in sorted(notes.items())}, open(os.path.join(ROOT, 'data', 'grammar_notes.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'{len(notes)} fiches écrites dans data/grammar_notes.json')
