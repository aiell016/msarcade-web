from pathlib import Path
import base64,io,json,wave,zipfile

bank = {}
with zipfile.ZipFile('samples.zip') as archive:
    for name in archive.namelist():
        with wave.open(io.BytesIO(archive.read(name))) as w:
            assert w.getparams()[:3] == (1,1,11025)
            bank[Path(name).stem] = base64.b64encode(w.readframes(w.getnframes())).decode()
scripts = '\n'.join(Path(name+'.js').read_text(encoding='utf8') for name in ('runtime','models','shapes','tempest','auto','samples','app'))
scripts = scripts.replace('/*BANK*/{}',json.dumps(bank,indent=1))
Path('index.html').write_text(Path('ui.html').read_text(encoding='utf8').replace('<!--SCRIPTS-->','<script>\n(()=>{\n'+scripts+'\n})();\n</script>'),encoding='utf8')
