# enc.py scene fps out.webp [poster.webp t]
import asyncio,base64,sys,io,time
from playwright.async_api import async_playwright
from PIL import Image
sc,fps,out=sys.argv[1],int(sys.argv[2]),sys.argv[3]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=await b.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8795/dev/home/?scene='+sc);await pg.wait_for_selector('body[data-ready]')
        n=await pg.evaluate("Vignette.scene.length");ims=[];N=round(n*fps/1000)
        for i in range(N):
            d=await pg.evaluate("t=>{Vignette.frame(t*60/1000);return Vignette.png()}",i*1000/fps);ims.append(Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB'))
        await b.close()
    t0=time.time();dur=[round((i+1)*1000/fps)-round(i*1000/fps) for i in range(N)]
    ims[0].save(out,save_all=True,append_images=ims[1:],duration=dur,loop=0,lossless=True,quality=60,method=4,kmin=1000,kmax=1001,minimize_size=False)
    if len(sys.argv)>4: ims[int(float(sys.argv[5])*fps/1000)].save(sys.argv[4],lossless=True,method=6)
    import os;print(out,N,'frames',ims[0].size,os.path.getsize(out)//1024,'KB',round(time.time()-t0),'s',errs)
asyncio.run(main())
