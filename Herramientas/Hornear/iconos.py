# Hornea los iconos de las armas: abre el juego, le pide cada icono y los guarda en arte/iconos.json (webp en base64).
# Volver a correrlo si cambia un modelo de arma. Uso: python3 iconos.py ruta/al/index.html
import asyncio,sys,json,os
from playwright.async_api import async_playwright
RAIZ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=await b.new_page(); await pg.goto('file://'+os.path.abspath(sys.argv[1])); await pg.wait_for_function('!!window.J',timeout=120000); await pg.evaluate('J.quieto=true')
        r=await pg.evaluate('''async()=>{const o={};for(const id of J.idsArmas){const u=J.icono(J.renderer,id);const im=new Image();im.src=u;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);o[id]=c.toDataURL('image/webp',.82).split(',')[1]}return o}''')
        json.dump(r,open(os.path.join(RAIZ,'arte','iconos.json'),'w')); print(len(r),'iconos',sum(map(len,r.values()))//1024,'KB'); await b.close()
asyncio.run(main())
