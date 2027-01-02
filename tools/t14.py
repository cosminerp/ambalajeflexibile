# fețele una lângă alta când se tipărește și verso-ul: ambele vizibile, lucrezi pe una, o ascunzi, o mărești, copiezi pe cealaltă
# v3.0: „Ambele” se poate alege mereu (versoul alb apare marcat „fără tipar”); prima copiere pe versoul alb cere acordul, cu prețul
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import asyncio, sys
sys.path.insert(0,ROOT + '/tools')
from run import *
S='/tmp/shots/'
ST = """(()=>{ const st=document.getElementById('stage').getBoundingClientRect(), f=document.getElementById('paneF').getBoundingClientRect(), b=document.getElementById('paneB').getBoundingClientRect();
  const tf=document.getElementById('ptagF').getBoundingClientRect(), tb=document.getElementById('ptagB').getBoundingClientRect(), sp=document.querySelector('.stop').getBoundingClientRect();
  return {both:document.getElementById('stage').classList.contains('both'), side:ELD.S.side, vwm:ELD.VWM, fw:Math.round(f.width), bw:Math.round(b.width), sw:Math.round(st.width),
    bLeft:Math.round(b.left-st.left), tagF:tf.width>0, tagB:tb.width>0, tagTop:Math.round(tf.top-st.top), tagBottom:Math.round(tf.bottom-st.top), stopBottom:Math.round(sp.bottom-st.top),
    bagTop:Math.round(ELD.VIEW().oy), sideA:!document.getElementById('sideA').hidden, pressed:['sideF','sideB','sideA'].filter(i=>document.getElementById(i).getAttribute('aria-pressed')==='true'),
    mini:getComputedStyle(document.getElementById('mini')).display, scrollW:document.documentElement.scrollWidth}; })()"""
async def main():
    async with async_playwright() as pw:
        # ---------- calculator ----------
        b,pg,errs=await page(pw,1440,900,False)
        await pg.evaluate("document.querySelector('[data-mstart=plic]').click()"); await pg.wait_for_timeout(1800)
        r = await pg.evaluate(ST); print('fără verso:', r['both'], 'verso ascuns:', r['bw'] == 0, 'Ambele disponibil:', r['sideA'])
        await pg.click('#vchk'); await pg.wait_for_timeout(1500)
        r = await pg.evaluate(ST)
        print('cu verso: ambele', r['both'], '| lucrezi pe', r['side'], '| lățimi', r['fw'], r['bw'], 'din', r['sw'], '| verso începe la', r['bLeft'])
        print('  etichete', r['tagF'], r['tagB'], '| eticheta sub butoane:', r['tagTop'] > r['stopBottom'], '| deasupra ambalajului:', r['tagBottom'] < r['bagTop'] - 30, '| apăsat', r['pressed'], '| miniatura', r['mini'])
        print('  ok' if r['both'] and r['side']=='b' and abs(r['fw']-r['bw'])<=1 and abs(r['bLeft']-r['sw']/2)<=1 and r['tagTop']>r['stopBottom'] and r['pressed']==['sideA'] and r['mini']=='none' else '  GREȘIT')
        await pg.screenshot(path=S+'both_d.png')
        # atingi fața: lucrezi pe ea
        st = await pg.evaluate("(()=>{const r=document.getElementById('paneF').getBoundingClientRect(); return [r.left+12, r.top+r.height-30];})()")
        await pg.mouse.click(st[0], st[1]); await pg.wait_for_timeout(500)
        print('atingi fața ->', await pg.evaluate("[ELD.S.side, document.getElementById('paneF').classList.contains('on')]"))
        # pune și pe verso: același element, în același loc
        n0 = await pg.evaluate("ELD.C.b.getObjects().length")
        await pg.evaluate("(()=>{ const c=ELD.C.f, o=c.getObjects().find(x=>x.kind!=='legal'); c.setActiveObject(o); c.fire('selection:created',{target:o}); c.requestRenderAll(); })()"); await pg.wait_for_timeout(400)
        lbl = await pg.evaluate("document.getElementById('oOther')?.textContent")
        await pg.click('#oOther'); await pg.wait_for_timeout(900)
        if await pg.evaluate("document.getElementById('dlg').open"):
            print('acord verso cu prețul:', (await pg.inner_text('#dlgB')).replace(chr(10), ' | ')[:160]); await pg.click('[data-vqa="ok"]'); await pg.wait_for_timeout(900)
        r2 = await pg.evaluate("(()=>{ const a=ELD.C.f.getActiveObject(), bs=ELD.C.b.getObjects(), z=bs[bs.length-1]; return [bs.length, Math.abs(a.left-z.left)<0.01 && Math.abs(a.top-z.top)<0.01 && Math.abs(a.scaleX-z.scaleX)<1e-6, z.kind]; })()")
        print('buton:', lbl, '| verso:', n0, '->', r2[0], '| același loc și mărime:', r2[1], r2[2])
        # doar versoul, mai mare
        await pg.evaluate("ELD.C.f.discardActiveObject(); ELD.C.f.requestRenderAll()")
        await pg.click('#ptagB [data-pfocus]'); await pg.wait_for_timeout(700)
        r = await pg.evaluate(ST); print('doar versoul:', not r['both'], r['side'], r['vwm'], '| fața ascunsă:', r['fw'] == 0, '| verso pe toată scena:', r['bw'] == r['sw'], '| apăsat', r['pressed'], '| miniatura', r['mini'])
        await pg.click('#sideA'); await pg.wait_for_timeout(700)
        r = await pg.evaluate(ST); print('Ambele din nou:', r['both'], r['pressed'])
        # ascunzi versoul
        await pg.click('#ptagB [data-phide]'); await pg.wait_for_timeout(700)
        r = await pg.evaluate(ST); print('ascuns versoul:', not r['both'], r['side'], r['bw'] == 0, r['pressed'])
        await pg.click('#sideA'); await pg.wait_for_timeout(600)
        # zoom: ambele fețe se măresc la fel, etichetele dispar până revii
        await pg.click('#zin'); await pg.wait_for_timeout(400)
        print('zoom pe ambele:', await pg.evaluate("[JSON.stringify(ELD.C.f.viewportTransform)===JSON.stringify(ELD.C.b.viewportTransform), getComputedStyle(document.getElementById('ptagF')).display]"))
        await pg.click('[data-pan="c"]'); await pg.click('#zout'); await pg.wait_for_timeout(400)
        # debifezi verso-ul: înapoi la o față
        await pg.click('#vchk'); await pg.wait_for_timeout(800)
        r = await pg.evaluate(ST); print('fără verso din nou:', not r['both'], r['side'], 'Ambele disponibil:', r['sideA'])
        print('ERRS', [e for e in errs if 'PAGEERROR' in e][:5]); await b.close()
        # ---------- telefon ----------
        b,pg,errs=await page(pw,390,844,True)
        await pg.evaluate("document.querySelector('[data-mstart=maieu]').click()"); await pg.wait_for_timeout(1800)
        await pg.click('#vchk'); await pg.wait_for_timeout(1500)
        r = await pg.evaluate(ST)
        print('telefon: ambele', r['both'], r['fw'], r['bw'], '| etichete', r['tagF'], r['tagB'], '| sub butoane:', r['tagTop'] > r['stopBottom'], '| deasupra ambalajului:', r['tagBottom'] < r['bagTop'] - 30, '| lățime pagină', r['scrollW'])
        await pg.screenshot(path=S+'both_m.png')
        await pg.click('#ptagF .ptn'); await pg.wait_for_timeout(500)
        print('telefon, atingi „Față”:', await pg.evaluate("ELD.S.side"))
        print('ERRS', [e for e in errs if 'PAGEERROR' in e][:5]); await b.close()
asyncio.run(main())
