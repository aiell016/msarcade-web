from pathlib import Path
scripts = '\n'.join(Path(name+'.js').read_text(encoding='utf8') for name in ('runtime','models','shapes','tempest','auto','app'))
Path('index.html').write_text(Path('ui.html').read_text(encoding='utf8').replace('<!--SCRIPTS-->','<script>\n(()=>{\n'+scripts+'\n})();\n</script>'),encoding='utf8')
