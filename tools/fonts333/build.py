"""Copy pinned Latin fonts and their licenses for first-party hosting."""
from pathlib import Path
import json,subprocess,tempfile,shutil
here=Path(__file__).resolve().parent
dest=here.parents[1]/'fonts333'
dest.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as work:
    deps=json.loads((here/'sources.json').read_text())
    for name,(version,integrity) in deps.items():
        slug='@fontsource/'+name
        source=Path(work)/'node_modules'/slug
        if not source.exists():
            lock={'lockfileVersion':3,'packages':{'':{'dependencies':{'@fontsource/'+k:v[0] for k,v in deps.items()}}}}
            for k,(ver,digest) in deps.items():
                lock['packages']['node_modules/@fontsource/'+k]={'version':ver,'integrity':digest,'resolved':f'https://registry.npmjs.org/@fontsource/{k}/-/{k}-{ver}.tgz'}
            Path(work,'package.json').write_text(json.dumps(lock['packages']['']))
            Path(work,'package-lock.json').write_text(json.dumps(lock))
            subprocess.run(['npm','ci','--ignore-scripts','--no-audit','--no-fund'],cwd=work,check=True)
        shutil.copyfile(source/'files'/f'{name}-latin-400-normal.woff2',dest/f'{name}.woff2')
        shutil.copyfile(source/'LICENSE',dest/f'{name}-LICENSE.txt')
