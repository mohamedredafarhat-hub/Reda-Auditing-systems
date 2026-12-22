#!/usr/bin/env python3
"""Joins the parts into ONE self-contained HTML file (the dashboard).
Usage:  python3 build.py            -> writes the file named in manifest.json ("output")
        python3 build.py out.html   -> writes to a path you choose
Only the Python standard library is needed."""
import json,sys,os,hashlib
here=os.path.dirname(os.path.abspath(__file__))
M=json.load(open(os.path.join(here,'manifest.json'),encoding='utf8'))
rd=lambda p:open(os.path.join(here,p),encoding='utf8').read()
html=''.join(rd(p) for p in M['html']).replace('{{LOGO_DATAURI}}',rd(M['logo']))
import html as _h
nav='\n      '.join('<button type="button" data-go="%s">%s</button>'%(g['id'],_h.escape(g['label'],quote=False)) for g in M['pages'])
html=html.replace('{{NAV_BUTTONS}}',nav)
js='\n'.join(rd(p) for p in M['js']).replace('{{PAGE_IDS}}',json.dumps([g['id'] for g in M['pages']]))
out=rd(M['head'])+'<style>'+rd(M['css'])+'</style>'+html+rd(M['scripts_open'])+js+rd(M['close'])
target=sys.argv[1] if len(sys.argv)>1 else os.path.join(here,M['output'])
open(target,'w',encoding='utf8').write(out)
print('built',os.path.abspath(target),len(out),'chars, sha256',hashlib.sha256(out.encode('utf8')).hexdigest()[:16])
