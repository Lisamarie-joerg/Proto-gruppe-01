from pathlib import Path
import hashlib
import shutil
folder = Path(__file__).resolve().parent
def parts():
    for i in range(1,12):
        yield (folder / f'Teil-{i:02}.bin').read_bytes()
expected = 'fa1788a90cdb5daeceb2bd57b05266625ce5942759b47348ac8b17770bafd73e'
digest = hashlib.sha256()
for part in parts():
    digest.update(part)
if digest.hexdigest() != expected:
    raise ValueError('Dateiteile unvollstaendig oder fehlerhaft')
roots = [folder.parent]
if folder.parent.parent.name == '00_Endabgabe':
    roots.append(folder.parent.parent)
for root in roots:
    target = root / '02_Webseite/archicad/Objektbibliotheken 27.lcf'
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists():
        print('Schon vorhanden, unveraendert:', target)
        continue
    with target.open('xb') as out:
        for part in parts():
            out.write(part)
    print('Erstellt:', target)
