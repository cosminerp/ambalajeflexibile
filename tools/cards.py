import asyncio, sys, base64, io, os
sys.path.insert(0,'/home/claude/eld/tools')
from run import *
from PIL import Image
O='/home/claude/eld/assets/cards/'; os.makedirs(O, exist_ok=True)
async def main():
    async with async_playwright() as pw:
        b,pg,errs=await page(pw)
        for prod in ['plic','maieu','banana','sac','menajer']:
            await pg.evaluate("location.hash='#alege'"); await pg.wait_for_timeout(300)
            await pg.click(f'[data-start="{prod}"]'); await pg.wait_for_timeout(1500)
            url=await pg.evaluate("""async (p) => { const S=ELD.S; const c = await ELD.renderMock({prod:S.prod, size:S.size, film:S.film, view:'f', objs:{f:ELD.sideObjs('f')}, px:p==='folie'?0:560, pw:760}); return c.toDataURL('image/png'); }""", prod)
            im=Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA')
            bb=im.getbbox(); im=im.crop(bb); im.thumbnail((620,620))
            im.save(O+prod+'.webp','WEBP',quality=86,method=6)
            print(prod, im.size, os.path.getsize(O+prod+'.webp'))
        print('ERRS', errs[:5])
        await b.close()
asyncio.run(main())
