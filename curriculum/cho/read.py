# Читает позиции из книги: python3 curriculum/cho/read.py
# Книга лежит у хозяина: .work/sources/books/cho-1-elementary.pdf, в git её нет. Нужен pdftotext.
# Доски записаны знаками: @ чёрный камень, ! белый. Два столбца, подпись «problem N» под доской.
import json
import re
import subprocess

BOOK = '.work/sources/books/cho-1-elementary.pdf'
OUT = '.work/cho-900.json'

text = subprocess.run(['pdftotext', '-layout', BOOK, '-'], capture_output=True, text=True, check=True).stdout
columns = [[], []]
found = {}
for line in text.replace('\f', '\n').split('\n'):
    for row in re.finditer(r'\S{19}', line):
        columns[row.start() >= 20].append(row.group())
    for caption in re.finditer(r'problem\s+(\d+)', line):
        at = caption.start() >= 20
        rows, columns[at] = columns[at], []
        stones = {'@': [], '!': []}
        for y, row in enumerate(rows):
            for x, sign in enumerate(row):
                if sign in stones:
                    stones[sign].append(chr(97 + x) + chr(97 + y))
        found[int(caption.group(1))] = [stones['@'], stones['!']]
assert sorted(found) == list(range(1, 901))
with open(OUT, 'w') as file:
    json.dump(found, file)
print(f'Позиций: {len(found)}')
