import asyncio, sys, json
from playwright.async_api import async_playwright
URL = "http://127.0.0.1:8766/naughty-cat/index.html#test"

def pose(nose=(0.5,0.42), sh=0.1, lw=None, rw=None, dx=0.0, dy=0.0):
    # normalized, un-mirrored (game mirrors x). sh = half shoulder width
    lm = [{"x":0.5,"y":0.9,"visibility":0.0} for _ in range(33)]
    nx, ny = nose[0]+dx, nose[1]+dy
    lm[0] = {"x":nx,"y":ny,"visibility":0.99}
    lm[11] = {"x":nx+sh,"y":ny+0.08,"visibility":0.99}
    lm[12] = {"x":nx-sh,"y":ny+0.08,"visibility":0.99}
    if lw: lm[15] = {"x":lw[0],"y":lw[1],"visibility":0.99}
    if rw: lm[16] = {"x":rw[0],"y":rw[1],"visibility":0.99}
    return lm

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width":393,"height":852}, device_scale_factor=2)
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append("console:"+m.text) if m.type=="error" else None)
        await pg.goto(URL)
        await pg.screenshot(path="/home/claude/tests/s0_start.png")
        await pg.evaluate("p => window.__fake = p", pose())
        await pg.click("#startBtn")
        await pg.wait_for_timeout(1800)
        ph = await pg.evaluate("__game.phase"); print("after calib:", ph)
        await pg.wait_for_timeout(3600)
        print("phase:", await pg.evaluate("__game.phase"))
        res = {}
        W, H = 393, 852
        for kind in ["cup","yarn","scare","block","freeze"]:
            for want in ["good","miss"]:
                await pg.evaluate("p => window.__fake = p", pose())
                await pg.wait_for_timeout(300)
                await pg.evaluate(f"__game.forceEvent('{kind}')")
                ev = await pg.evaluate("({...__game.ev})")
                # act
                for i in range(80):
                    e = await pg.evaluate("__game.ev && ({...__game.ev})")
                    if not e or e.get("done"): break
                    if want == "good":
                        if kind == "cup":
                            tx, ty = 1 - e["tx"]/W, e["ty"]/H
                            await pg.evaluate("p => window.__fake = p", pose(lw=(tx,ty)))
                        elif kind == "yarn":
                            await pg.evaluate("p => window.__fake = p", pose(dy=0.12))
                        elif kind == "scare":
                            await pg.evaluate("p => window.__fake = p", pose(lw=(0.55,0.25), rw=(0.45,0.25)))
                        elif kind == "block":
                            # screen dir -> normalized: screen left = larger lm.x
                            await pg.evaluate("p => window.__fake = p", pose(dx=-0.1*e["dir"]))
                        elif kind == "freeze":
                            await pg.evaluate("p => window.__fake = p", pose())
                    else:
                        if kind == "freeze":
                            j = 0.06 if i % 2 else -0.06
                            await pg.evaluate("p => window.__fake = p", pose(dx=j))
                        else:
                            await pg.evaluate("p => window.__fake = p", pose())
                    if i == 12 and want == "good": await pg.screenshot(path=f"/home/claude/tests/s_{kind}.png")
                    await pg.wait_for_timeout(100)
                e = await pg.evaluate("__game.ev && ({...__game.ev})")
                res[f"{kind}/{want}"] = e and e.get("result")
                await pg.wait_for_timeout(900)
        print(json.dumps(res, indent=1))
        print("stats", await pg.evaluate("JSON.stringify(__game.stats)"))
        # jump to end
        await pg.evaluate("__game.skip(200)")
        await pg.wait_for_timeout(1500)
        print("phase end:", await pg.evaluate("__game.phase"))
        await pg.screenshot(path="/home/claude/tests/s_end.png")
        print("errors:", errs)
        await b.close()
if __name__=="__main__": asyncio.run(main())
